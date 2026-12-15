"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";

/**
 * The site's single orchestrated moment: the opening headline, text and buttons rise in, then the
 * product. Respects the system "reduce motion" setting and the app's own one (html[data-motion]).
 */
function useNoMotion() {
  const reduced = useReducedMotion();
  const [appReduced, setAppReduced] = React.useState(false);
  React.useEffect(() => setAppReduced(document.documentElement.dataset.motion === "reduced"), []);
  return reduced || appReduced;
}

const ease = [0.22, 1, 0.36, 1] as const;

export function RevealGroup({ children, className }: { children: React.ReactNode; className?: string }) {
  const off = useNoMotion();
  return (
    <motion.div className={className} initial={off ? false : "hidden"} animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}>
      {React.Children.map(children, (child) =>
        child ? (
          <motion.div variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease } } }}>{child}</motion.div>
        ) : null,
      )}
    </motion.div>
  );
}

export function RevealItem({ children, className, delay = 0.2 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const off = useNoMotion();
  return (
    <motion.div className={className} initial={off ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay, ease }}>
      {children}
    </motion.div>
  );
}
