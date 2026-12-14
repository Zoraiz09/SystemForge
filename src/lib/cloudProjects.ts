"use client";

import type { Project } from "./types";
import { getSupabase } from "./supabase";
import { currentUser } from "./auth";

// Cloud persistence for signed-in users: projects are rows in the Supabase
// Postgres `projects` table, PDF reports are objects in the `reports`
// Storage bucket. Row Level Security limits every query to the owner's data.

export interface ProjectSummary {
  id: string;
  name: string;
  idea: string;
  updatedAt: string;
}

const pendingSync = new Map<string, ReturnType<typeof setTimeout>>();

/** Upsert a project to the cloud, debounced so rapid edits cost one write. */
export function syncProject(project: Project, delayMs = 800) {
  if (!getSupabase() || !currentUser()) return;
  const prev = pendingSync.get(project.id);
  if (prev) clearTimeout(prev);
  pendingSync.set(
    project.id,
    setTimeout(() => {
      pendingSync.delete(project.id);
      void saveCloudProject(project);
    }, delayMs),
  );
}

export async function saveCloudProject(project: Project): Promise<void> {
  const sb = getSupabase();
  const user = currentUser();
  if (!sb || !user) return;
  const { error } = await sb.from("projects").upsert({
    id: project.id,
    user_id: user.id,
    name: project.name,
    idea: project.idea,
    data: project,
    updated_at: new Date().toISOString(),
  });
  if (error) console.error("cloud save failed:", error.message);
}

export async function listCloudProjects(): Promise<ProjectSummary[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from("projects")
    .select("id, name, idea, updated_at")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(friendly(error.message));
  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    idea: r.idea,
    updatedAt: r.updated_at,
  }));
}

export async function getCloudProject(id: string): Promise<Project | null> {
  const sb = getSupabase();
  if (!sb || !currentUser()) return null;
  const { data, error } = await sb
    .from("projects")
    .select("data")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("cloud load failed:", error.message);
    return null;
  }
  return (data?.data as Project) ?? null;
}

export async function deleteCloudProject(id: string): Promise<void> {
  const sb = getSupabase();
  const user = currentUser();
  if (!sb || !user) return;
  const { error } = await sb.from("projects").delete().eq("id", id);
  if (error) throw new Error(friendly(error.message));
  // Best effort: remove its stored report too.
  await sb.storage.from("reports").remove([`${user.id}/${id}.pdf`]);
}

/**
 * Upload a report PDF to Supabase Storage and return a time-limited signed
 * link (the bucket is private, so the link is the only way to share it).
 */
export async function uploadReport(
  projectId: string,
  pdf: Blob,
  expiresInSeconds = 60 * 60 * 24 * 7,
): Promise<string> {
  const sb = getSupabase();
  const user = currentUser();
  if (!sb || !user) throw new Error("Sign in to save reports to the cloud.");
  const path = `${user.id}/${projectId}.pdf`;
  const up = await sb.storage
    .from("reports")
    .upload(path, pdf, { contentType: "application/pdf", upsert: true });
  if (up.error) throw new Error(friendly(up.error.message));
  const signed = await sb.storage
    .from("reports")
    .createSignedUrl(path, expiresInSeconds);
  if (signed.error || !signed.data) {
    throw new Error(friendly(signed.error?.message ?? "Could not create link"));
  }
  return signed.data.signedUrl;
}

function friendly(msg: string): string {
  if (/schema cache|does not exist|relation/i.test(msg)) {
    return "Cloud database isn't set up yet — run supabase/schema.sql in the Supabase SQL editor.";
  }
  if (/bucket not found/i.test(msg)) {
    return "Storage bucket 'reports' is missing — run supabase/schema.sql in the Supabase SQL editor.";
  }
  return msg;
}
