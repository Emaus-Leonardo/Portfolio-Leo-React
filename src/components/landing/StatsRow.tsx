import React, { useEffect, useRef } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { stats } from "../../util/landing";
import { useLang } from "../../i18n";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];
const STEP = 0.14; // seconds between one stat and the next

/** Counts from 0 up to a whole number once `run` turns true. */
function Count({ to, run, delay, reduce }: { to: number; run: boolean; delay: number; reduce: boolean }) {
  const mv = useMotionValue(reduce ? to : 0);
  const text = useTransform(mv, (v) => String(Math.round(v)));
  useEffect(() => {
    if (!run || reduce) return;
    const controls = animate(mv, to, { duration: 0.9 + to * 0.06, delay, ease });
    return () => controls.stop();
  }, [run, reduce, to, delay, mv]);
  return <motion.span>{text}</motion.span>;
}

interface StatsRowProps {
  /** Number size and the horizontal padding of each cell. */
  size?: "lg" | "md";
}

// Each stat enters in turn: its divider draws down, the figure rises out of a mask (numbers also
// count up, the infinity sign spins in), then the label fades up. Runs once, when the row is seen.
export default function StatsRow({ size = "lg" }: StatsRowProps) {
  const { t } = useLang();
  const reduce = !!useReducedMotion();
  const ref = useRef<HTMLDListElement>(null);
  const run = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });

  const figure = size === "lg" ? "text-6xl md:text-7xl" : "text-5xl md:text-6xl";
  const pad = size === "lg" ? "px-6 md:px-10" : "px-6 md:px-8";

  return (
    <dl ref={ref} className="grid grid-cols-2 md:grid-cols-4 gap-y-10">
      {stats.map((s, i) => {
        const d = i * STEP;
        const n = /^\d+$/.test(s.value) ? Number(s.value) : null;
        // phones: dividers on the 2nd and 4th cell; wider screens: on every cell but the first
        const divider = i === 0 ? "hidden" : i % 2 ? "block" : "hidden md:block";
        return (
          <div key={s.key} className={`relative ${pad}`}>
            <motion.span
              aria-hidden="true"
              className={`absolute left-0 top-0 h-full w-px origin-top bg-black/10 ${divider}`}
              initial={reduce ? false : { scaleY: 0 }}
              animate={run || reduce ? { scaleY: 1 } : { scaleY: 0 }}
              transition={{ duration: 0.9, delay: d, ease }}
            />
            <dd className={`overflow-hidden pb-[0.06em] ${figure} font-normal tracking-[-0.05em] text-neutral-900 leading-none tabular-nums`}>
              <span className="sr-only">{s.value}</span>
              <motion.span
                aria-hidden="true"
                className="inline-block"
                initial={reduce ? false : n === null ? { y: "110%", scale: 0.4, rotate: -120 } : { y: "110%" }}
                animate={run || reduce ? { y: 0, scale: 1, rotate: 0 } : undefined}
                transition={
                  n === null
                    ? { type: "spring", stiffness: 140, damping: 14, delay: d + 0.15 }
                    : { duration: 0.8, delay: d + 0.1, ease }
                }
              >
                {n === null ? s.value : <Count to={n} run={run} delay={d + 0.1} reduce={reduce} />}
              </motion.span>
            </dd>
            <motion.dt
              className="mt-5 text-xs md:text-sm uppercase tracking-wide text-neutral-500"
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={run || reduce ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.7, delay: d + 0.35, ease }}
            >
              {t(s.key)}
            </motion.dt>
          </div>
        );
      })}
    </dl>
  );
}
