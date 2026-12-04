import { ArrowLeft } from "lucide-react";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useConfig } from "../../lib/queries/use-config.js";

interface Section {
  heading: string;
  paragraphs: string[];
}

/** Shown wherever the founder's contact address is needed; the real address is supplied before launch. */
const CONTACT = "{CONTACT_EMAIL}";

/** A public, plain-text document page: draft banner, version line, numbered sections. */
export function LegalLayout({ doc }: { doc: "privacy" | "terms" }): JSX.Element {
  const { t } = useTranslation("legal");
  const { legal } = useConfig();
  const version = doc === "privacy" ? legal.privacyVersion : legal.termsVersion;
  const sections = t(`${doc}.sections`, {
    returnObjects: true,
    contactEmail: CONTACT,
  }) as unknown as Section[];
  return (
    <main className="min-h-screen bg-ground p-6 text-ink">
      <article className="page-in mx-auto flex max-w-[70ch] flex-col gap-6 pb-16">
        <Link
          to="/signin"
          className="inline-flex min-h-11 items-center gap-2 text-control font-semibold text-accent hover:underline"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          {t("back")}
        </Link>
        <header className="flex flex-col gap-2">
          <h1 className="text-screen font-extrabold">{t(`${doc}.title`)}</h1>
          <p className="text-meta text-ink-secondary">
            {version === "" ? "" : t("version", { version })}
          </p>
          <p role="note" className="rounded-md bg-urgent-tint p-3 text-small text-on-urgent">
            {t("beta")}
          </p>
        </header>
        {sections.map((section) => (
          <section key={section.heading} className="flex flex-col gap-2">
            <h2 className="text-title font-extrabold">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="text-body">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </article>
    </main>
  );
}
