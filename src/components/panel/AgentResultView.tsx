"use client";

import { motion } from "framer-motion";
import type { AgentResult } from "@/lib/types";

export function AgentResultView({ result }: { result: AgentResult }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-4"
    >
      {result.summary && (
        <p className="text-sm leading-relaxed text-fg">{result.summary}</p>
      )}
      {result.sections.map((section, i) => (
        <div key={i} className="border border-edge bg-bg">
          <div className="mono border-b border-edge px-3 py-2 text-[11px] tracking-widest text-accent uppercase">
            {section.heading}
          </div>
          <div className="px-3 py-2.5">
            {section.body && (
              <p className="text-[13px] leading-relaxed text-muted">
                {section.body}
              </p>
            )}
            {section.items && section.items.length > 0 && (
              <ul className={section.body ? "mt-2 space-y-2.5" : "space-y-2.5"}>
                {section.items.map((item, j) => {
                  // Short values sit inline on the right; long ones (prose the
                  // model sometimes puts in `value`) drop to their own line.
                  const longValue = !!item.value && item.value.length > 24;
                  return (
                    <li key={j}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[13px] text-fg">{item.label}</span>
                        {item.value && !longValue && (
                          <span className="mono shrink-0 text-[12px] text-muted">
                            {item.value}
                          </span>
                        )}
                      </div>
                      {item.value && longValue && (
                        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                          {item.value}
                        </p>
                      )}
                      {item.detail && (
                        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                          {item.detail}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ))}
    </motion.div>
  );
}
