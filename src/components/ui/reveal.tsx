"use client";
import { useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "framer-motion";

function subscribe() { return () => {}; }

export function Reveal({ children, delay=0, className="" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  // The server cannot know the motion setting, so it sends the hidden start state. Swapping to a plain
  // div only after hydration creates a new element, without the leftover opacity: 0.
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  if (reduce && mounted) return <div className={className}>{children}</div>;
  return <motion.div className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.55, delay, ease: "easeOut" }}>{children}</motion.div>;
}
