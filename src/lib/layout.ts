import dagre from "dagre";
import type { Edge, Node } from "@xyflow/react";
import type { Architecture, ArchNode } from "./types";

export const NODE_WIDTH = 210;
export const NODE_HEIGHT = 84;

export type ServiceNodeData = ArchNode & Record<string, unknown>;

/**
 * Runs a dagre top-to-bottom layout over the architecture and returns
 * positioned React Flow nodes + edges. React Flow does not position
 * generated nodes for us, so this is required to avoid an overlapping mess.
 */
export function layoutArchitecture(arch: Architecture): {
  nodes: Node<ServiceNodeData>[];
  edges: Edge[];
} {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "TB", nodesep: 60, ranksep: 90, marginx: 40, marginy: 40 });

  for (const node of arch.nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }
  // Use connections for layout edges; fall back to dependencies if needed.
  const edgePairs = arch.connections.length
    ? arch.connections.map((c) => ({ from: c.from, to: c.to, label: c.label }))
    : arch.nodes.flatMap((n) =>
        n.dependencies.map((d) => ({ from: n.id, to: d, label: undefined })),
      );

  const validIds = new Set(arch.nodes.map((n) => n.id));
  for (const e of edgePairs) {
    if (validIds.has(e.from) && validIds.has(e.to)) g.setEdge(e.from, e.to);
  }

  dagre.layout(g);

  const nodes: Node<ServiceNodeData>[] = arch.nodes.map((node) => {
    const pos = g.node(node.id);
    return {
      id: node.id,
      type: "service",
      position: {
        x: (pos?.x ?? 0) - NODE_WIDTH / 2,
        y: (pos?.y ?? 0) - NODE_HEIGHT / 2,
      },
      data: { ...node },
    };
  });

  const edges: Edge[] = edgePairs
    .filter((e) => validIds.has(e.from) && validIds.has(e.to))
    .map((e, i) => ({
      id: `e-${e.from}-${e.to}-${i}`,
      source: e.from,
      target: e.to,
      label: e.label,
      animated: false,
    }));

  return { nodes, edges };
}
