import { useEffect, useRef, useState } from "react";

export type IntroTarget = "title" | "role" | "text" | "cta" | "about" | `social${number}`;
/** draw: the selection is being dragged out (shows its size) · idle: drawn · out: fading away */
export type BoxState = "draw" | "idle" | "out";

export interface IntroState {
  running: boolean;
  /** Characters of the headline typed so far. */
  typed: number;
  role: boolean;
  text: "hidden" | "draft" | "final";
  cta: "hidden" | "empty" | "full";
  about: boolean;
  /** How many of the social links have appeared. */
  socials: number;
  boxes: Partial<Record<IntroTarget, BoxState>>;
  /** Where the agent's cursor is heading; null parks it off to the side. */
  cursor: { target: IntroTarget; at: "start" | "end" } | null;
  cursorVisible: boolean;
}

/** The page as it looks once the intro is over. */
const FINAL: IntroState = {
  running: false,
  typed: Number.POSITIVE_INFINITY,
  role: true,
  text: "final",
  cta: "full",
  about: true,
  socials: Number.POSITIVE_INFINITY,
  boxes: {},
  cursor: null,
  cursorVisible: false,
};
const BLANK: IntroState = {
  ...FINAL,
  running: true,
  typed: 0,
  role: false,
  text: "hidden",
  cta: "hidden",
  about: false,
  socials: 0,
};

const TYPE_MS = 28; // per letter of the headline

/**
 * A scripted "design agent" building the hero in about 3.5 seconds: its cursor glides to each
 * element, drags a selection around it and the element fills in. Nothing is generated: it is a
 * fixed list of timed steps, so the real content is always in the DOM underneath.
 */
export function useHeroIntro(enabled: boolean, titleLength: number, socialCount: number, onDone?: () => void): IntroState {
  const [state, setState] = useState<IntroState>(enabled ? BLANK : FINAL);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (!enabled) {
      setState(FINAL);
      return undefined;
    }
    setState(BLANK);

    const timers: number[] = [];
    let typing = 0;
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const patch = (p: Partial<IntroState>) => setState((s) => ({ ...s, ...p }));
    const box = (id: IntroTarget, b: BoxState) => setState((s) => ({ ...s, boxes: { ...s.boxes, [id]: b } }));
    const go = (target: IntroTarget, edge: "start" | "end") => patch({ cursor: { target, at: edge }, cursorVisible: true });
    // glide to the element's corner, then drag its selection out to the opposite one
    const select = (id: IntroTarget, glideAt: number, glide = 260, draw = 480) => {
      at(glideAt, () => go(id, "start"));
      at(glideAt + glide, () => {
        box(id, "draw");
        go(id, "end");
      });
      at(glideAt + glide + draw, () => box(id, "idle"));
    };

    // headline
    select("title", 0);
    at(520, () => {
      let n = 0;
      typing = window.setInterval(() => {
        n += 1;
        patch({ typed: n });
        if (n >= titleLength) window.clearInterval(typing);
      }, TYPE_MS);
    });
    // role line
    select("role", 650);
    at(950, () => patch({ role: true }));
    // paragraph: first as a grey draft, then in its final colour
    select("text", 1070);
    at(1370, () => patch({ text: "draft" }));
    // button: an empty pill first, its label after
    select("cta", 1480);
    at(1780, () => patch({ cta: "empty", text: "final" }));
    at(2100, () => patch({ cta: "full" }));
    // the text link, then each social link in turn: quick, small selections
    select("about", 1950, 150, 220);
    at(2150, () => patch({ about: true }));
    for (let i = 0; i < socialCount; i += 1) {
      const g = 2200 + i * 170;
      select(`social${i}`, g, 130, 200);
      at(g + 170, () => patch({ socials: i + 1 }));
    }
    const end = 2200 + Math.max(0, socialCount - 1) * 170 + 400;
    // clean up: selections and cursor go, the real page stays
    at(end, () => {
      setState((s) => {
        const out: IntroState["boxes"] = {};
        (Object.keys(s.boxes) as IntroTarget[]).forEach((k) => (out[k] = "out"));
        return { ...s, boxes: out, cursor: null, cursorVisible: false };
      });
    });
    at(end + 450, () => {
      setState(FINAL);
      doneRef.current?.();
    });

    return () => {
      timers.forEach(clearTimeout);
      window.clearInterval(typing);
    };
  }, [enabled, titleLength, socialCount]);

  return state;
}
