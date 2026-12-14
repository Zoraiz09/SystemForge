"use client";

import { create } from "zustand";
import { nanoid } from "nanoid";
import type {
  AgentResult,
  AgentType,
  Architecture,
  ArchitectureScore,
  ArchNode,
  CloudPlan,
  MarketAnalysis,
  Project,
} from "./types";
import { saveProject } from "./persistence";
import { apiPost } from "./api";

/** The architecture a cloud plan request is currently running for. */
let cloudInflight: Architecture | null = null;

export function analysisKey(agent: AgentType, nodeId?: string) {
  return `${nodeId ?? "__global__"}:${agent}`;
}

/** Extract the API's friendly error message from a failed response. */
async function errorMessage(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (body?.error) return String(body.error);
  } catch {
    /* not JSON */
  }
  return `Request failed (${res.status})`;
}

interface ActiveAnalysis {
  agent: AgentType;
  scopeId?: string; // node id, or undefined for whole-system
}

interface WorkspaceState {
  project: Project | null;
  selectedNodeId: string | null;
  generating: boolean;
  regenerating: boolean;
  /** Keys (analysisKey) currently running. */
  pending: Record<string, boolean>;
  /** Error messages keyed by analysisKey. */
  errors: Record<string, string>;
  /** Which analysis the drawer is showing (null = drawer closed). */
  active: ActiveAnalysis | null;
  /** Whether the Architecture Council modal is open. */
  councilOpen: boolean;
  /** Market & competition analysis drawer state. */
  marketOpen: boolean;
  marketPending: boolean;
  marketError: string | null;
  /** Architecture score drawer state. */
  scoreOpen: boolean;
  scorePending: boolean;
  scoreError: string | null;
  /** Cloud deployment plan drawer state. */
  cloudOpen: boolean;
  cloudPending: boolean;
  cloudError: string | null;

  initProject: (idea: string, architecture: Architecture) => Project;
  loadProject: (project: Project) => void;
  selectNode: (nodeId: string | null) => void;
  setGenerating: (v: boolean) => void;

  /** Run (or reveal cached) analysis for an agent against the current scope. */
  runAgent: (agent: AgentType) => Promise<void>;
  closeAnalysis: () => void;
  openCouncil: () => void;
  closeCouncil: () => void;
  /** Run (or reveal cached) market & competition analysis. */
  runMarket: (force?: boolean) => Promise<void>;
  closeMarket: () => void;
  /** Run (or reveal cached) architecture score. */
  runScore: (force?: boolean) => Promise<void>;
  closeScore: () => void;
  /**
   * Run (or reveal cached) cloud deployment plan. With reveal=false it is
   * prepared in the background without opening the drawer.
   */
  runCloud: (force?: boolean, reveal?: boolean) => Promise<void>;
  closeCloud: () => void;
  /** Re-generate the architecture from the same idea, clearing analyses. */
  regenerate: () => Promise<void>;
}

export const useWorkspace = create<WorkspaceState>((set, get) => ({
  project: null,
  selectedNodeId: null,
  generating: false,
  regenerating: false,
  pending: {},
  errors: {},
  active: null,
  councilOpen: false,
  marketOpen: false,
  marketPending: false,
  marketError: null,
  scoreOpen: false,
  scorePending: false,
  scoreError: null,
  cloudOpen: false,
  cloudPending: false,
  cloudError: null,

  initProject: (idea, architecture) => {
    const now = Date.now();
    const project: Project = {
      id: nanoid(10),
      name: architecture.projectName || "Untitled System",
      idea,
      architecture,
      analyses: {},
      createdAt: now,
      updatedAt: now,
    };
    set({
      project,
      selectedNodeId: null,
      active: null,
      errors: {},
      marketOpen: false,
      marketError: null,
      scoreOpen: false,
      scoreError: null,
      cloudOpen: false,
      cloudPending: false,
      cloudError: null,
    });
    cloudInflight = null;
    saveProject(project);
    return project;
  },

  loadProject: (project) => {
    cloudInflight = null;
    set({
      project,
      selectedNodeId: null,
      active: null,
      errors: {},
      marketOpen: false,
      marketError: null,
      scoreOpen: false,
      cloudOpen: false,
      cloudPending: false,
      cloudError: null,
    });
  },

  selectNode: (nodeId) => set({ selectedNodeId: nodeId }),

  setGenerating: (v) => set({ generating: v }),

  runAgent: async (agent) => {
    const { project, selectedNodeId } = get();
    if (!project) return;
    const scopeId = selectedNodeId ?? undefined;
    const node: ArchNode | undefined = scopeId
      ? project.architecture.nodes.find((n) => n.id === scopeId)
      : undefined;
    const key = analysisKey(agent, scopeId);

    // Always reveal the drawer for this analysis (and close the other drawers).
    set({
      active: { agent, scopeId },
      marketOpen: false,
      scoreOpen: false,
      cloudOpen: false,
    });

    // Cached? just show it.
    if (project.analyses[key]) return;

    set((s) => ({
      pending: { ...s.pending, [key]: true },
      errors: { ...s.errors, [key]: "" },
    }));

    try {
      const res = await apiPost("/api/agent", {
          agent,
          idea: project.idea,
          architectureSummary: project.architecture.summary,
          nodeLabel: node?.label,
          nodePurpose: node?.purpose,
          nodeStack: node?.recommendedStack,
        });
      if (!res.ok) throw new Error(await errorMessage(res));
      const data = (await res.json()) as { result: AgentResult };
      const current = get().project;
      if (!current) return;
      const updated: Project = {
        ...current,
        analyses: { ...current.analyses, [key]: data.result },
      };
      set({ project: updated });
      saveProject(updated);
    } catch (e) {
      set((s) => ({
        errors: {
          ...s.errors,
          [key]: e instanceof Error ? e.message : "Analysis failed",
        },
      }));
    } finally {
      set((s) => ({ pending: { ...s.pending, [key]: false } }));
    }
  },

  closeAnalysis: () => set({ active: null }),

  openCouncil: () => set({ councilOpen: true }),
  closeCouncil: () => set({ councilOpen: false }),

  runMarket: async (force = false) => {
    const project = get().project;
    if (!project) return;
    // Reveal the market drawer (and close the other drawers).
    set({ marketOpen: true, active: null, scoreOpen: false, cloudOpen: false });
    if (project.marketAnalysis && !force) return;

    set({ marketPending: true, marketError: null });
    try {
      const res = await apiPost("/api/market", {
          idea: project.idea,
          summary: project.architecture.summary,
        });
      if (!res.ok) throw new Error(await errorMessage(res));
      const data = (await res.json()) as { analysis: MarketAnalysis };
      const current = get().project;
      if (!current) return;
      const updated: Project = { ...current, marketAnalysis: data.analysis };
      set({ project: updated });
      saveProject(updated);
    } catch (e) {
      set({
        marketError:
          e instanceof Error ? e.message : "Market analysis failed",
      });
    } finally {
      set({ marketPending: false });
    }
  },

  closeMarket: () => set({ marketOpen: false }),

  runScore: async (force = false) => {
    const project = get().project;
    if (!project) return;
    set({ scoreOpen: true, active: null, marketOpen: false, cloudOpen: false });
    if (project.score && !force) return;

    set({ scorePending: true, scoreError: null });
    try {
      const res = await apiPost("/api/score", {
          idea: project.idea,
          architecture: project.architecture,
        });
      if (!res.ok) throw new Error(await errorMessage(res));
      const data = (await res.json()) as { score: ArchitectureScore };
      const current = get().project;
      if (!current) return;
      const updated: Project = { ...current, score: data.score };
      set({ project: updated });
      saveProject(updated);
    } catch (e) {
      set({
        scoreError: e instanceof Error ? e.message : "Scoring failed",
      });
    } finally {
      set({ scorePending: false });
    }
  },

  closeScore: () => set({ scoreOpen: false }),

  runCloud: async (force = false, reveal = true) => {
    const project = get().project;
    if (!project) return;
    if (reveal) {
      set({ cloudOpen: true, active: null, marketOpen: false, scoreOpen: false });
    }
    const arch = project.architecture;
    if (project.cloudPlan && !force) return;
    if (cloudInflight === arch) return; // already planning this architecture

    cloudInflight = arch;
    set({ cloudPending: true, cloudError: null });
    const isLatest = () => cloudInflight === arch;
    try {
      const res = await apiPost("/api/cloud", {
        idea: project.idea,
        architecture: arch,
      });
      if (!res.ok) throw new Error(await errorMessage(res));
      const data = (await res.json()) as { plan: CloudPlan };
      const current = get().project;
      // Background runs can finish after the user switched projects or
      // regenerated the architecture; a plan for a stale one is discarded.
      if (!isLatest() || !current || current.architecture !== arch) return;
      const updated: Project = { ...current, cloudPlan: data.plan };
      set({ project: updated });
      saveProject(updated);
    } catch (e) {
      if (isLatest()) {
        set({
          cloudError: e instanceof Error ? e.message : "Cloud planning failed",
        });
      }
    } finally {
      if (isLatest()) {
        cloudInflight = null;
        set({ cloudPending: false });
      }
    }
  },

  closeCloud: () => set({ cloudOpen: false }),

  regenerate: async () => {
    const project = get().project;
    if (!project || get().regenerating) return;
    set({ regenerating: true });
    try {
      const res = await apiPost("/api/generate", { idea: project.idea });
      if (!res.ok) throw new Error(await errorMessage(res));
      const data = (await res.json()) as { architecture: Architecture };
      const updated: Project = {
        ...project,
        name: data.architecture.projectName || project.name,
        architecture: data.architecture,
        analyses: {}, // previous analyses are stale
        score: undefined, // score is architecture-level, so it's now stale
        cloudPlan: undefined, // cloud plan maps nodes, so it's now stale
        // marketAnalysis is idea-level, so it survives an architecture regenerate
      };
      set({
        project: updated,
        selectedNodeId: null,
        active: null,
        errors: {},
        marketOpen: false,
        scoreOpen: false,
        cloudOpen: false,
      });
      saveProject(updated);
      // The new architecture needs a fresh cloud plan (prepared in background).
      void get().runCloud(false, false);
    } catch {
      /* keep existing architecture on failure */
    } finally {
      set({ regenerating: false });
    }
  },
}));
