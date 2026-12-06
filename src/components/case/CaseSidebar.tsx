import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useLang } from "../../i18n";
import type { Project } from "../../util/projects";

const hostOf = (url: string): string | null => {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
};

interface CaseSidebarProps {
  project: Project;
  total: number;
}

// "Get Info"-style panel: app icon, name, kind, and the facts about the project.
export default function CaseSidebar({ project, total }: CaseSidebarProps) {
  const { t } = useLang();
  const kind = t(project.technologies.includes("Python") ? "case.kind.desktop" : "case.kind.web");
  const summary = t(`proj.${project.slug}`);
  const demoHost = project.demo ? hostOf(project.demo) ?? project.demo : null;
  const rows: { label: string; value: React.ReactNode }[] = [
    { label: t("case.kind"), value: kind },
    {
      label: t("case.stack"),
      value: (
        <ul className="flex flex-wrap gap-1.5">
          {project.technologies.map((tech) => (
            <li key={tech} className="h-6 px-2.5 inline-flex items-center rounded-full bg-black/[0.04] text-[12px] leading-none text-neutral-700">
              {tech}
            </li>
          ))}
        </ul>
      ),
    },
    ...(demoHost ? [{ label: t("case.demo"), value: <span className="font-mono text-[13px] break-all">{demoHost}</span> }] : []),
    ...(project.github ? [{ label: t("case.source"), value: "GitHub" }] : []),
  ];

  return (
    <aside>
      <div className="surface-flat rounded-[20px] p-6">
        <header className="flex items-center gap-4">
          <img
            src={project.iconImg}
            alt=""
            className="w-14 h-14 shrink-0 rounded-[16px] object-cover object-top ring-1 ring-black/10"
          />
          <div className="min-w-0">
            <h1 className="text-xl font-medium tracking-[-0.03em] leading-tight text-neutral-900">{project.title}</h1>
            <p className="mt-1 text-[13px] leading-none text-neutral-500">
              {kind} <span aria-hidden="true">·</span>{" "}
              <span className="font-mono tabular-nums">
                {String(project.index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
              </span>
            </p>
          </div>
        </header>

        {summary && <p className="mt-5 text-[15px] leading-[1.65] text-neutral-600 [text-wrap:pretty]">{summary}</p>}

        <dl className="mt-6 border-t border-black/10">
          {rows.map((r) => (
            <div
              key={r.label}
              className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-x-4 py-3.5 border-b border-black/[0.07]"
            >
              <dt className="text-[13px] text-neutral-400">{r.label}</dt>
              <dd className="min-w-0 text-sm leading-snug text-neutral-900 [text-wrap:pretty]">{r.value}</dd>
            </div>
          ))}
        </dl>

        {project.demo ? (
          <a
            href={project.demo}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex w-full items-center justify-between gap-4 h-11 px-4 rounded-xl bg-[#0071e3] text-white font-medium hover:bg-[#0a84ff] transition-colors"
          >
            {t("case.open")} <ArrowUpRight className="w-4 h-4" />
          </a>
        ) : (
          <span className="mt-6 inline-flex w-full items-center h-11 px-4 rounded-xl bg-[#ebebe8] text-neutral-500 cursor-not-allowed">
            {t("case.nodemo")}
          </span>
        )}
      </div>

      {/* signature */}
      <Link to="/about" className="mt-5 flex items-center gap-3 px-6 group">
        <img src="/img/profileAbout.png" alt="" className="w-9 h-9 rounded-full object-cover object-[50%_25%] grayscale ring-1 ring-black/10" />
        <span className="text-sm leading-tight">
          <span className="block text-neutral-900 font-medium">{t("case.built")}</span>
          <span className="block text-neutral-500 group-hover:text-neutral-900 transition-colors">{t("case.more")}</span>
        </span>
      </Link>
    </aside>
  );
}
