import React from "react";
import EntryPointCta from "../ui/entry-point-cta";
import { profile } from "../../content/profile";
import { socials } from "../../util/landing";
import { CV_FILE, downloads } from "../../util/downloads";
import { useFileExists } from "../../hooks/useFileExists";
import { useLang } from "../../i18n";

const social = (name: string) => {
  const found = socials.find((s) => s.name === name);
  if (!found) throw new Error(`Missing social link: ${name}`);
  return found;
};
const linkedin = social("LinkedIn");
// The big link opens the e-mail client once an address is set in profile.ts; LinkedIn until then.
const touchHref = profile.email ? `mailto:${profile.email}` : linkedin.href;
const touchExternal = !profile.email;
const touchLabel = profile.email || `${linkedin.name} · ${linkedin.handle}`;

// The closing section: one big link (colour blooms from where the cursor enters, see entry-point-cta)
// and, under it, the real links: CV, e-mail and socials.
export default function Contact() {
  const { t, lang } = useLang();
  const hasCv = useFileExists(CV_FILE);
  const cv = hasCv ? { href: CV_FILE, filename: undefined } : downloads(lang).cv;

  const links = [
    { label: t("contact.touch"), href: touchHref, external: touchExternal, variant: "primary" as const },
    {
      label: t("contact.cv"),
      href: cv.href,
      external: hasCv,
      download: hasCv ? undefined : cv.filename,
      variant: "ghost" as const,
    },
    ...socials.map((s) => ({ label: s.name, href: s.href, external: true })),
  ];

  return (
    <div className="px-3 sm:px-5 pt-3 sm:pt-5 pb-3 sm:pb-5">
      <EntryPointCta
        id="contact"
        theme="paper"
        href={touchHref}
        external={touchExternal}
        className="scroll-mt-8 [--epcta-radius:1.5rem] [--epcta-min-h:min(48svh,350px)] [--epcta-headline:clamp(2.25rem,5.6vw,4.75rem)]"
        eyebrow={`${t("contact.label")} · ${profile.nickname}`}
        headline={`${t("contact.title1")} ${t("contact.title2")}`}
        details={[touchLabel, `${profile.location[lang]} · GMT-3`]}
        links={links}
      />
    </div>
  );
}
