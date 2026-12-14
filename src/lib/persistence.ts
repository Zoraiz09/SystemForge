import type { Project } from "./types";
import { syncProject } from "./cloudProjects";

// Two layers of persistence:
// 1. sessionStorage keeps the CURRENT project so a refresh or direct
//    /workspace/[id] link works during a visit (works signed out).
// 2. When the user is signed in, every save is also synced to the Supabase
//    `projects` table, so projects survive across devices and sessions.

const KEY = "systemforge.current.v1";

export function getProject(id: string): Project | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return undefined;
    const project = JSON.parse(raw) as Project;
    return project.id === id ? project : undefined;
  } catch {
    return undefined;
  }
}

export function saveProject(project: Project) {
  if (typeof window === "undefined") return;
  syncProject(project);
  try {
    window.sessionStorage.setItem(
      KEY,
      JSON.stringify({ ...project, updatedAt: Date.now() }),
    );
  } catch {
    /* storage unavailable or full — ignore */
  }
}
