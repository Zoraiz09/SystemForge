"use client";

import { motion } from "framer-motion";
import type { AgentResult } from "@/lib/types";

export function AgentResultView({ result }: { result: AgentResult }) {
  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.07 } } }}
      className="space-y-4"
    >
      {result.summary && (
        <motion.p
          variants={sectionVar}
          className="text-sm leading-relaxed text-fg"
        >
          {result.summary}
        </motion.p>
      )}
      {result.sections.map((section, i) => (
        <motion.div key={i} variants={sectionVar} className="border border-edge bg-bg">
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
        </motion.div>
      ))}
    </motion.div>
  );
}

const sectionVar = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
} as const;
