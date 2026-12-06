import React, { useCallback, useLayoutEffect, useState, type RefObject } from "react";
import { motion } from "framer-motion";
import type { IntroState, IntroTarget } from "../../hooks/useHeroIntro";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SELECT = "#0071e3"; // selection colour: the site's accent
const AGENT = "#7c3aed"; // the agent's own cursor, so it reads as someone else's
const PAD = 5;

/** Layer names, as in a design tool. Small items (the social links) get a bare selection, no tag. */
const NAMES: Partial<Record<string, string>> = {
  title: "# headline",
  role: "# role",
  text: "# intro",
  cta: "# button",
  about: "# link",
};

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
type Boxes = Partial<Record<IntroTarget, Box>>;

interface AgentOverlayProps {
  state: IntroState;
  /** The element the overlay is positioned in (its offset parent). */
  containerRef: RefObject<HTMLElement>;
  /** The elements the agent works on. */
  targets: Record<IntroTarget, RefObject<HTMLElement>>;
}

const Handle = ({ className }: { className: string }) => (
  <span aria-hidden="true" className={`absolute h-[7px] w-[7px] bg-white border ${className}`} style={{ borderColor: SELECT }} />
);

// A design tool's selection layer, drawn over the real hero: it measures the live elements, so it
// never changes the layout underneath it. Purely decorative (aria-hidden, no pointer events).
export default function AgentOverlay({ state, containerRef, targets }: AgentOverlayProps) {
  const [boxes, setBoxes] = useState<Boxes>({});
  const [size, setSize] = useState({ w: 0, h: 0 });

  const measure = useCallback(() => {
    const root = containerRef.current;
    if (!root) return;
    const base = root.getBoundingClientRect();
    const next: Boxes = {};
    (Object.keys(targets) as IntroTarget[]).forEach((id) => {
      const el = targets[id].current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      next[id] = { x: r.left - base.left - PAD, y: r.top - base.top - PAD, w: r.width + PAD * 2, h: r.height + PAD * 2 };
    });
    setBoxes((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    setSize((prev) => (prev.w === base.width && prev.h === base.height ? prev : { w: base.width, h: base.height }));
  }, [containerRef, targets]);

  // the content underneath is laid out from the start (only hidden), so one measure is enough
  useLayoutEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  // re-measure as selections are drawn: the role line grows while it types
  useLayoutEffect(() => {
    measure();
  }, [measure, state.boxes]);

  const park = { x: size.w * 0.92, y: size.h * 0.78 };
  const c = state.cursor && boxes[state.cursor.target];
  const cursor = c && state.cursor ? (state.cursor.at === "start" ? { x: c.x, y: c.y } : { x: c.x + c.w, y: c.y + c.h }) : park;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
      {(Object.keys(targets) as IntroTarget[]).map((id) => {
        const st = state.boxes[id];
        const b = boxes[id];
        if (!st || !b) return null;
        return (
          <motion.div
            key={id}
            className="absolute"
            style={{ left: b.x, top: b.y }}
            initial={{ width: 0, height: 0, opacity: 1 }}
            animate={{ width: b.w, height: b.h, opacity: st === "out" ? 0 : 1 }}
            transition={{ width: { duration: 0.34, ease }, height: { duration: 0.34, ease }, opacity: { duration: 0.35 } }}
          >
            <span className="absolute inset-0 border" style={{ borderColor: SELECT }} />
            <Handle className="-left-[3.5px] -top-[3.5px]" />
            <Handle className="-right-[3.5px] -top-[3.5px]" />
            <Handle className="-bottom-[3.5px] -left-[3.5px]" />
            <Handle className="-bottom-[3.5px] -right-[3.5px]" />
            {NAMES[id] && (
            <span
              className={`absolute whitespace-nowrap rounded-[5px] px-1.5 py-[3px] font-mono text-[11px] leading-none text-white ${
                // the role sits tight between two blocks, so its tag goes to the side
                id === "role" ? "left-full top-0 ml-2" : "-top-[22px] left-[-1px]"
              }`}
              style={{ background: SELECT }}
            >
              {NAMES[id]}
            </span>
            )}
            {NAMES[id] && (
            <span
              className={`absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-[5px] px-1.5 py-[3px] font-mono text-[11px] leading-none tabular-nums text-white transition-opacity duration-200 ${
                st === "draw" ? "opacity-100" : "opacity-0"
              }`}
              style={{ background: SELECT }}
            >
              {Math.round(b.w - PAD * 2)} × {Math.round(b.h - PAD * 2)}
            </span>
            )}
          </motion.div>
        );
      })}

      <motion.div
        key="cursor"
        className="absolute left-0 top-0"
        initial={{ x: park.x, y: park.y, opacity: 0 }}
        animate={{ x: cursor.x, y: cursor.y, opacity: state.cursorVisible ? 1 : 0 }}
        transition={{ x: { duration: 0.36, ease }, y: { duration: 0.36, ease }, opacity: { duration: 0.2 } }}
      >
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.25))" }}>
          <path d="M2 1.5v15.2l4.2-3.8 2.9 6.5 2.6-1.2-2.9-6.3 5.8-.2L2 1.5Z" fill={AGENT} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </motion.div>
    </div>
  );
}
