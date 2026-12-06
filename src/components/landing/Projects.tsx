import React, { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import HelixRibbonHero, { type HelixProject } from "../ui/helix-ribbon-hero";
import { featuredProjects, projects } from "../../util/projects";
import { useLang } from "../../i18n";

// Same ink as the dark block in the About page, so the band belongs to the site.
const INK = "#0c0c10";
const PAPER = "#fafafa";
// Height of the fixed menu bar: the pinned scene keeps its grid clear of it.
const MENU_BAR = 32;

const toHelix = (p: (typeof projects)[number]): HelixProject => ({
  src: p.img,
  title: p.title,
  href: `/work/${p.slug}`,
});

/**
 * The pinned scroll story: a ribbon of every project spins through the screen, then the featured
 * ones land as a grid you can click. The grid is the way into each case study.
 */
export default function Projects() {
  const { t } = useLang();
  const navigate = useNavigate();
  const ribbon = useMemo(() => projects.map(toHelix), []);
  const grid = useMemo(() => featuredProjects.map(toHelix), []);

  return (
    <section id="projects" className="relative rounded-b-[1.5rem] sm:rounded-b-[2rem]" style={{ background: INK }}>
      <HelixRibbonHero
        showNav={false}
        topInset={MENU_BAR + 12}
        screens={5}
        greeting={t("projects.l1")}
        name={t("projects.l2")}
        portrait="/img/profileAbout.png"
        portraitAlt=""
        portraitPosition="50% 25%"
        projects={ribbon}
        gridProjects={grid}
        onOpen={(p) => p.href && navigate(p.href)}
        count={`( ${projects.length} ${t("projects.count")} )`}
        bio={t("projects.bio")}
        scrollHint={t("projects.scroll")}
        background={INK}
        foreground={PAPER}
      />
      <div className="flex justify-center px-5 pb-12 pt-4 sm:pb-16" style={{ color: PAPER }}>
        <Link
          to="/work"
          className="group inline-flex items-center gap-2 h-12 px-6 rounded-full border border-white/25 hover:bg-white hover:text-black transition-colors"
        >
          {t("projects.all")}
          <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </section>
  );
}
