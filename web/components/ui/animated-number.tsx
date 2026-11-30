"use client";
import * as React from "react";
import { animate, useReducedMotion } from "motion/react";
import { formatNumber } from "@/lib/utils";

/** Counts up to `value`; renders the final value immediately when reduced motion is requested. */
export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = React.useState(0);
  const previous = React.useRef(0);

  React.useEffect(() => {
    if (reduce) return;
    const controls = animate(previous.current, value, {
      duration: 0.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(Math.round(v)),
      onComplete: () => { previous.current = value; },
    });
    return () => controls.stop();
  }, [value, reduce]);

  return <span className={className}>{formatNumber(reduce ? value : shown)}</span>;
}
