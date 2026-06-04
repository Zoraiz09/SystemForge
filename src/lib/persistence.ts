import type { Project } from "./types";

// Session-scoped persistence: only the CURRENT project is kept, in
// sessionStorage, so a page refresh or direct /workspace/[id] link still works
// during a visit. Nothing is stored long-term and there is no projects history
// — everything clears when the browser tab is closed.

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
  try {
    window.sessionStorage.setItem(
      KEY,
      JSON.stringify({ ...project, updatedAt: Date.now() }),
    );
  } catch {
    /* storage unavailable or full — ignore */
  }
}
