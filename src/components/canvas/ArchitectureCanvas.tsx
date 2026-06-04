"use client";

import { useEffect, useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  type Node,
} from "@xyflow/react";
import { ServiceNode } from "./ServiceNode";
import { layoutArchitecture, type ServiceNodeData } from "@/lib/layout";
import { useWorkspace } from "@/lib/store";
import type { Architecture } from "@/lib/types";

const nodeTypes = { service: ServiceNode };

function Canvas({ architecture }: { architecture: Architecture }) {
  const selectNode = useWorkspace((s) => s.selectNode);
  const selectedNodeId = useWorkspace((s) => s.selectedNodeId);

  const laidOut = useMemo(
    () => layoutArchitecture(architecture),
    [architecture],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState<Node<ServiceNodeData>>(
    laidOut.nodes,
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState(laidOut.edges);

  // Re-layout when the architecture changes (e.g. loading a different project).
  useEffect(() => {
    setNodes(laidOut.nodes);
    setEdges(laidOut.edges);
  }, [laidOut, setNodes, setEdges]);

  // Reflect selection from the store onto nodes.
  useEffect(() => {
    setNodes((ns) =>
      ns.map((n) => ({ ...n, selected: n.id === selectedNodeId })),
    );
  }, [selectedNodeId, setNodes]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={(_, node) => selectNode(node.id)}
      onPaneClick={() => selectNode(null)}
      fitView
      fitViewOptions={{ padding: 0.25 }}
      minZoom={0.3}
      maxZoom={1.6}
      proOptions={{ hideAttribution: false }}
    >
      <Background
        variant={BackgroundVariant.Dots}
        gap={28}
        size={1}
        color="var(--edge)"
      />
      <Controls showInteractive={false} position="bottom-right" />
    </ReactFlow>
  );
}

export function ArchitectureCanvas({
  architecture,
}: {
  architecture: Architecture;
}) {
  return (
    <ReactFlowProvider>
      <Canvas architecture={architecture} />
    </ReactFlowProvider>
  );
}
