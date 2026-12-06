import * as React from "react";
import Matter from "matter-js";


export interface FallingItem {
  label: string;
  /** Extra classes for this item's pill (colours, border). */
  className?: string;
}

interface FallingBadgesProps {
  items: FallingItem[];
  /** The drop starts when this turns true (and only then). */
  active?: boolean;
  /** Sizing and look shared by every pill: height, padding, font, rounding. */
  pillClassName?: string;
  /** Height and any border/background of the box that holds the pile. */
  className?: string;
  onSettled?: () => void;
  onGrab?: () => void;
}

const PHYS = { gravity: 2.1, restitution: 0.04, friction: 0.9, frictionStatic: 1.4, frictionAir: 0.012, density: 0.006, stagger: 45 };
const DT = 1000 / 120;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export default function FallingBadges({
  items,
  active = true,
  pillClassName = "h-12 px-6 rounded-full",
  className = "",
  onSettled,
  onGrab,
}: FallingBadgesProps) {
  const zoneRef = React.useRef<HTMLDivElement>(null);
  const elRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const cb = React.useRef({ onSettled, onGrab });
  cb.current = { onSettled, onGrab };
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  // random fall order, kept for as long as the items are the same
  const list = React.useMemo(() => [...items].sort(() => Math.random() - 0.5), [items]);

  React.useEffect(() => {
    const zone = zoneRef.current;
    if (!zone) return;
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width);
      const h = Math.round(e.contentRect.height);
      setSize((s) => (Math.abs(s.w - w) > 8 || s.h !== h ? { w, h } : s));
    });
    ro.observe(zone);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    const zone = zoneRef.current;
    if (!active || !zone || !size.w) return;
    const { Engine, Bodies, Body, Composite, Constraint, Sleeping } = Matter;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = size.w;
    const H = size.h;
    const T = 200;

    const engine = Engine.create({ enableSleeping: true, positionIterations: 24, velocityIterations: 16, constraintIterations: 4 });
    engine.gravity.y = PHYS.gravity;
    Composite.add(engine.world, [
      Bodies.rectangle(W / 2, H - 3 + T / 2, W * 3, T, { isStatic: true, friction: 1, slop: 0.01 }),
      Bodies.rectangle(-T / 2, H / 2 - 600, T, H + 1600, { isStatic: true }),
      Bodies.rectangle(W + T / 2, H / 2 - 600, T, H + 1600, { isStatic: true }),
      Bodies.rectangle(W / 2, -1400 - T / 2, W * 3, T, { isStatic: true }),
    ]);

    type B = Matter.Body & { el: HTMLDivElement; w: number; h: number };
    const els = elRefs.current.slice(0, list.length).filter(Boolean) as HTMLDivElement[];
    els.forEach((el) => (el.style.visibility = "hidden"));
    const bodies: B[] = els.map((el) => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const b = Bodies.rectangle(rnd(w / 2 + 4, Math.max(w / 2 + 5, W - w / 2 - 4)), 0, w, h, {
        chamfer: { radius: Math.max(2, h / 2 - 1) },
        restitution: PHYS.restitution,
        friction: PHYS.friction,
        frictionStatic: PHYS.frictionStatic,
        frictionAir: PHYS.frictionAir,
        density: PHYS.density,
        sleepThreshold: 40,
        slop: 0.01,
      }) as B;
      b.el = el;
      b.w = w;
      b.h = h;
      // heavier to turn, so the words land readable instead of tumbling upside down
      Body.setInertia(b, b.inertia * 4);
      return b;
    });

    let raf = 0;
    let running = false;
    let last = 0;
    let acc = 0;
    let spawned = 0;
    let settledOnce = false;
    let drag: Matter.Constraint | null = null;
    const timers: number[] = [];

    const render = () => {
      for (const b of bodies)
        b.el.style.transform = `translate(${(b.position.x - b.w / 2).toFixed(1)}px,${(b.position.y - b.h / 2).toFixed(1)}px) rotate(${b.angle.toFixed(4)}rad)`;
    };
    const tick = (ts: number) => {
      if (!last) last = ts;
      acc += Math.min(50, ts - last);
      last = ts;
      while (acc >= DT) {
        Engine.update(engine, DT);
        acc -= DT;
      }
      render();
      if (spawned === bodies.length && !drag && bodies.every((b) => b.isSleeping)) {
        running = false;
        last = 0;
        acc = 0;
        if (!settledOnce) {
          settledOnce = true;
          cb.current.onSettled?.();
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!running) {
        running = true;
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    const place = (b: B, y: number) => {
      Body.setPosition(b, { x: b.position.x, y });
      Body.setAngle(b, rnd(-0.3, 0.3));
      Composite.add(engine.world, b);
      Body.setVelocity(b, { x: rnd(-1.2, 1.2), y: rnd(3, 6) });
      Body.setAngularVelocity(b, rnd(-0.015, 0.015));
    };

    const local = (e: PointerEvent) => {
      const r = zone.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const offs: (() => void)[] = [];
    bodies.forEach((b) => {
      const el = b.el;
      const down = (e: PointerEvent) => {
        if (!engine.world.bodies.includes(b)) return;
        e.preventDefault();
        cb.current.onGrab?.();
        el.setPointerCapture(e.pointerId);
        el.style.cursor = "grabbing";
        const p = local(e);
        const dx = p.x - b.position.x;
        const dy = p.y - b.position.y;
        const c = Math.cos(-b.angle);
        const s = Math.sin(-b.angle);
        drag = Constraint.create({ pointA: p, bodyB: b, pointB: { x: dx * c - dy * s, y: dx * s + dy * c }, stiffness: 0.12, damping: 0.08, length: 0 });
        Composite.add(engine.world, drag);
        Sleeping.set(b, false);
        wake();
      };
      const move = (e: PointerEvent) => {
        if (!drag || drag.bodyB !== b) return;
        drag.pointA = local(e);
        Sleeping.set(b, false);
      };
      const end = () => {
        if (drag && drag.bodyB === b) {
          Composite.remove(engine.world, drag);
          drag = null;
          el.style.cursor = "grab";
          bodies.forEach((x) => Sleeping.set(x, false));
          wake();
        }
      };
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", end);
      el.addEventListener("pointercancel", end);
      offs.push(() => {
        el.removeEventListener("pointerdown", down);
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", end);
        el.removeEventListener("pointercancel", end);
      });
    });

    if (reduce) {
      bodies.forEach((b, i) => place(b, -60 - i * 45));
      for (let i = 0; i < 1800; i++) Engine.update(engine, DT);
      render();
      bodies.forEach((b) => (b.el.style.visibility = "visible"));
      spawned = bodies.length;
      settledOnce = true;
      cb.current.onSettled?.();
    } else {
      bodies.forEach((b, i) =>
        timers.push(
          window.setTimeout(() => {
            place(b, -50 - rnd(0, 120));
            b.el.style.visibility = "visible";
            spawned++;
            wake();
          }, 200 + i * PHYS.stagger),
        ),
      );
    }

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      offs.forEach((off) => off());
      Composite.clear(engine.world, false);
      Engine.clear(engine);
    };
  }, [active, size, list]);

  return (
    <div ref={zoneRef} className={`relative overflow-hidden ${className}`} aria-hidden="true">
      {list.map((b, i) => (
        <div
          key={b.label + i}
          ref={(el) => {
            elRefs.current[i] = el;
          }}
          // touch-pan-y: a vertical swipe still scrolls the page; a sideways drag grabs the pill
          className={`absolute left-0 top-0 flex cursor-grab touch-pan-y select-none items-center whitespace-nowrap will-change-transform ${pillClassName} ${b.className ?? ""}`}
          style={{ visibility: "hidden" }}
        >
          {b.label}
        </div>
      ))}
    </div>
  );
}
