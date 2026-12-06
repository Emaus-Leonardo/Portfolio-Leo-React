import React, { useMemo, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { Hand } from "lucide-react";
import Reveal from "./Reveal";
import FallingBadges, { type FallingItem } from "../ui/falling-badges";
import { skillGroups } from "../../util/landing";
import { useLang, lines } from "../../i18n";

const TECH = "bg-white border border-black/[0.1] text-neutral-900";
// Soft skills are inked in, so the two kinds read apart in the pile.
const SOFT = "bg-neutral-900 border border-neutral-900 text-white";

export default function Skills() {
  const { t, lang } = useLang();
  const boxRef = useRef<HTMLDivElement>(null);
  // The pile drops once, when the box comes into view.
  const inView = useInView(boxRef, { once: true, margin: "0px 0px -25% 0px" });
  const [hint, setHint] = useState<"hidden" | "shown" | "done">("hidden");

  const names = useMemo(
    () => skillGroups.flatMap((g) => g.items.map((item) => ({ label: item.names?.[lang] ?? item.name, soft: g.id === "soft" }))),
    [lang],
  );
  const items: FallingItem[] = useMemo(() => names.map((n) => ({ label: n.label, className: n.soft ? SOFT : TECH })), [names]);

  return (
    <section id="skills" className="relative scroll-mt-8 py-28 md:py-40 px-5 sm:px-8">
      <div className="mx-auto max-w-7xl grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] gap-12 lg:gap-16 items-start">
        <Reveal>
          <p className="text-sm text-neutral-500">{t("skills.label")}</p>
          <h2 className="mt-6 text-4xl md:text-5xl font-medium tracking-[-0.04em] leading-[1.05] text-neutral-900 max-w-md">
            {lines(t("skills.title"))}
          </h2>
          <p
            aria-live="polite"
            className={`mt-8 inline-flex items-center gap-2 text-sm text-neutral-500 transition-all duration-500 ${
              hint === "shown" ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0"
            }`}
          >
            <Hand className={`w-4 h-4 ${hint === "shown" ? "animate-bounce" : ""}`} aria-hidden="true" />
            {t("skills.hint")}
          </p>
        </Reveal>

        {/* Screen readers get the plain list; the pile is the visual version of it. */}
        <ul className="sr-only" aria-label="Skills">
          {names.map((n) => (
            <li key={n.label}>{n.label}</li>
          ))}
        </ul>

        <div ref={boxRef} className="rounded-[28px] border border-black/[0.1]">
          <FallingBadges
            items={items}
            active={inView}
            pillClassName="h-10 px-4 text-[15px] sm:h-12 sm:px-6 sm:text-base rounded-full"
            className="h-[460px] sm:h-[380px] rounded-[28px]"
            onSettled={() => setHint((h) => (h === "done" ? h : "shown"))}
            onGrab={() => setHint("done")}
          />
        </div>
      </div>
    </section>
  );
}
