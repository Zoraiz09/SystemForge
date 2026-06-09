"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { ServiceNodeData } from "@/lib/layout";

const KIND_TAG: Record<string, string> = {
  frontend: "UI",
  gateway: "GW",
  service: "SVC",
  database: "DB",
  external: "EXT",
  infra: "INF",
};

function ServiceNodeImpl({ data, selected }: NodeProps) {
  const node = data as ServiceNodeData;
  const tag = KIND_TAG[node.kind] ?? "SVC";

  return (
    <div
      className={[
        "sf-rise lift group w-[210px] border bg-panel px-3 py-2.5",
        selected
          ? "sf-glow border-accent"
          : "border-edge hover:border-edge-strong hover:shadow-[0_4px_18px_-6px_rgba(0,0,0,0.6)]",
      ].join(" ")}
    >
      <Handle type="target" position={Position.Top} />
      <div className="flex items-center justify-between">
        <span
          className={[
            "mono text-[10px] tracking-widest",
            selected ? "text-accent" : "text-muted",
          ].join(" ")}
        >
          {tag}
        </span>
        <ComplexityDot complexity={node.complexity} />
      </div>
      <div className="mt-1 truncate text-sm font-medium text-fg">
        {node.label}
      </div>
      {node.recommendedStack?.length > 0 && (
        <div className="mono mt-1 truncate text-[11px] text-muted">
          {node.recommendedStack.slice(0, 3).join(" · ")}
        </div>
      )}
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function ComplexityDot({ complexity }: { complexity: string }) {
  const filled =
    complexity === "High" ? 3 : complexity === "Medium" ? 2 : 1;
  return (
    <span className="flex items-center gap-0.5" title={`${complexity} complexity`}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1 w-1.5"
          style={{
            background: i < filled ? "var(--accent)" : "var(--edge-strong)",
          }}
        />
      ))}
    </span>
  );
}

export const ServiceNode = memo(ServiceNodeImpl);
