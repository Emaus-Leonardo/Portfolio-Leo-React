import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Lanyard from "../Lanyard/Lanyard";
import { useTypewriter } from "../../hooks/useTypewriter";
import { useResponsive } from "../../hooks/useReponsive";
import { useBadgeTerminal } from "../../hooks/useBadgeTerminal";
import { createBadgeAssets, type BadgeAssets } from "../../util/badge";
import SplitText from "./SplitText";
import AgentOverlay from "./AgentOverlay";
import { useHeroIntro, type IntroTarget } from "../../hooks/useHeroIntro";
import DotGrid from "./DotGrid";
import { socials, skillGroups, badgeHandle } from "../../util/landing";
import { useLang } from "../../i18n";

const stack = skillGroups.filter((g) => g.id !== "soft").flatMap((g) => g.items.map((i) => i.name));

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];
const rise = (i: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay: 0.1 + i * 0.09, ease },
});

// Lives in memory, not storage: a reload (F5) plays the intro again, coming back to the home
// through the site's own routes does not.
let introSeen = false;
const fade = "transition-opacity duration-500";

// The intro plays on every page load, and never under reduced motion.
const shouldPlayIntro = () => {
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    return !introSeen;
  } catch {
    return false;
  }
};

export default function Hero() {
  const { t, lang } = useLang();
  const roles = useMemo(() => [t("hero.role1"), t("hero.role2")], [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const role = useTypewriter(roles);
  const title = t("hero.title");

  // Intro: a scripted "design agent" assembles the copy block (see useHeroIntro).
  const [introOn] = useState(shouldPlayIntro);
  const intro = useHeroIntro(introOn, title.length, socials.length, () => {
    introSeen = true;
  });
  const copyRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const roleRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const aboutRef = useRef<HTMLAnchorElement>(null);
  // one ref per social link: the agent selects each of them in turn
  const socialRefs = useMemo(() => socials.map(() => React.createRef<HTMLAnchorElement>()), []);
  const targets = useMemo(() => {
    const t: Partial<Record<IntroTarget, React.RefObject<HTMLElement>>> = {
      title: titleRef,
      role: roleRef,
      text: textRef,
      cta: ctaRef,
      about: aboutRef,
    };
    socialRefs.forEach((r, i) => (t[`social${i}`] = r));
    return t as Record<IntroTarget, React.RefObject<HTMLElement>>;
  }, [socialRefs]);
  // Without the intro the old entrance runs; with it, the intro's state decides what is visible.
  const anim = (i: number) => (introOn ? {} : rise(i));
  const mode = introOn ? "intro" : "page";
  const vis = (on: boolean) => (introOn ? `${fade} ${on ? "opacity-100" : "opacity-0"}` : "");
  const { isMobile, isDesktop } = useResponsive();
  const [badge, setBadge] = useState<BadgeAssets | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [backImage, setBackImage] = useState<string | null>(null);
  // Typing on the badge: when its back is showing, keys go to the terminal drawn on it.
  useBadgeTerminal({ enabled: flipped, handle: badgeHandle, onFrame: setBackImage });

  // The badge (WebGL + canvas work) starts after the headline has animated in,
  // so that heavy work never competes with the text animation on a reload.
  // Phones skip the badge entirely, so none of that work is done there.
  useEffect(() => {
    if (isMobile) return;
    let alive = true;
    const start = () => {
      createBadgeAssets("/img/profileAbout.png", { handle: badgeHandle }).then((assets) => {
        if (alive) setBadge(assets);
      });
    };
    const timer = setTimeout(() => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(start, { timeout: 800 });
      else start();
    }, 1400);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [isMobile]);

  return (
    <section id="home" className="relative min-h-screen px-5 sm:px-8 overflow-hidden">
      {/* Dotted texture that reacts to the cursor, fading out toward the edges */}
      <DotGrid
        className="absolute inset-0 w-full h-full"
        style={{
          WebkitMaskImage: "radial-gradient(70% 65% at 62% 45%, #000 25%, transparent 100%)",
          maskImage: "radial-gradient(70% 65% at 62% 45%, #000 25%, transparent 100%)",
        }}
      />

      <div className="mx-auto w-full max-w-7xl min-h-screen grid lg:grid-cols-[1.1fr_1fr] items-center">
        {/* Copy */}
        <div
          ref={copyRef}
          className="relative z-10 pt-32 pb-28 md:pt-36 md:pb-6 lg:pt-24 lg:pb-24 lg:pointer-events-none [&_a]:pointer-events-auto"
        >
          <h1 data-dot-block className="mt-6 text-[clamp(2.25rem,4.4vw,3.75rem)] font-medium leading-[1.05] tracking-[-0.04em] text-neutral-900">
            {introOn ? (
              <>
                <span className="sr-only">{title}</span>
                <span ref={titleRef} aria-hidden="true" className="inline-block">
                  {title.slice(0, intro.typed)}
                  {intro.running && intro.typed > 0 && intro.typed < title.length && (
                    <span className="relative inline-block w-0 align-baseline">
                      <span className="absolute left-0 top-[0.1em] block h-[0.85em] w-[0.06em] bg-[#0071e3]" />
                    </span>
                  )}
                  <span className="opacity-0">{title.slice(intro.typed)}</span>
                </span>
              </>
            ) : (
              <SplitText text={title} />
            )}
          </h1>

          <motion.p
            key={"role" + mode}
            data-dot-block
            {...anim(2)}
            transition={{ duration: 0.6, delay: 0.7, ease }}
            className={`relative mt-2 h-8 md:h-9 whitespace-nowrap text-xl md:text-2xl font-medium tracking-[-0.03em] text-neutral-400 ${vis(intro.role)}`}
          >
            <span className="caret">{role}</span>
            {/* invisible, as wide as the longest role: what the selection box measures */}
            <span ref={roleRef} aria-hidden="true" className="invisible absolute left-0 top-0">
              {roles.reduce((a, b) => (b.length > a.length ? b : a), "")}
            </span>
          </motion.p>

          <motion.p
            key={"text" + mode}
            ref={textRef}
            data-dot-block
            {...anim(2)}
            className={`mt-8 max-w-md text-base leading-relaxed transition-colors duration-500 ${
              introOn && intro.text !== "final" ? "text-neutral-300" : "text-neutral-600"
            } ${vis(intro.text !== "hidden")}`}
          >
            {t("hero.text")}
          </motion.p>

          <motion.div key={"cta" + mode} {...anim(3)} className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <a
              ref={ctaRef}
              href="#projects"
              className={`group inline-flex items-center gap-2 h-12 px-6 rounded-full bg-neutral-900 text-white font-medium hover:bg-black transition-colors ${vis(intro.cta !== "hidden")}`}
            >
              <span className={`inline-flex items-center gap-2 ${introOn ? `${fade} ${intro.cta === "full" ? "opacity-100" : "opacity-0"}` : ""}`}>
                {t("hero.cta")}
                <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </a>
            <a
              ref={aboutRef}
              href="#about"
              className={`text-neutral-900 underline underline-offset-4 decoration-black/20 hover:decoration-black transition-colors ${vis(intro.about)}`}
            >
              {t("hero.about")}
            </a>
          </motion.div>

          <motion.ul key={"soc" + mode} {...anim(4)} className="mt-16 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-neutral-500">
            {socials.map((s, i) => (
              <li key={s.name}>
                <a
                  ref={socialRefs[i]}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 hover:text-neutral-900 transition-colors ${vis(intro.socials > i)}`}
                >
                  {s.name}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </li>
            ))}
          </motion.ul>

          {intro.running && <AgentOverlay state={intro} containerRef={copyRef} targets={targets} />}
        </div>

        {/* Badge: hangs from the very top of the page, right below the menu bar. Not shown on phones. */}
        {!isMobile && (
          <div className="relative h-[560px] sm:h-[640px] -mx-5 sm:-mx-8 lg:absolute lg:inset-0 lg:h-auto lg:mx-0">
            <div
              aria-hidden="true"
              className="absolute left-1/2 lg:left-[73%] top-[56%] -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] sm:w-[560px] sm:h-[560px] rounded-full bg-[#0071e3]/[0.12] blur-3xl"
            />
            {badge && (
              <Lanyard
                frontImage={badge.front}
                backImage={backImage || badge.back}
                onFlip={setFlipped}
                strapImage={badge.strap}
                strapColor="#0b0b0d"
                cardColor="#ffffff"
                finish="glossy"
                cornerRadius={0.3}
                size={0.6}
                anchor={isDesktop ? "right" : "center"}
                strapLength={0.46}
                strapWidth={0.75}
                metal="silver"
                breeze={0.4}
              />
            )}
          </div>
        )}
      </div>

      {/* Stack ticker */}
      <div className="absolute bottom-0 inset-x-0 z-10 border-t border-black/10 bg-[#fafafa]/80 backdrop-blur-sm">
        <div
          className="overflow-hidden py-5"
          style={{
            WebkitMaskImage: "linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)",
            maskImage: "linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)",
          }}
        >
          <ul className="marquee flex w-max gap-12 text-sm text-neutral-500" aria-label="Stack">
            {[...stack, ...stack].map((name, i) => (
              <li key={i} className="flex items-center gap-12 whitespace-nowrap">
                {name}
                <span aria-hidden="true" className="w-1 h-1 rounded-full bg-neutral-300" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
