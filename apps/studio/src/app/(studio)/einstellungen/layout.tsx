import Link from "next/link";
import type { ReactNode } from "react";
import { requireSession } from "@/lib/session";

export default async function SettingsLayout({ children }: { children: ReactNode }) {
  const { can } = await requireSession();
  const tabs: [string, string, boolean][] = [
    ["/einstellungen", "Organisation & Tonalität", true],
    ["/einstellungen/benutzer", "Benutzer & Rollen", true],
    ["/einstellungen/protokoll", "Protokoll", can("audit.read")],
  ];
  return (
    <>
      <div className="eyebrow">Einstellungen</div>
      <nav aria-label="Einstellungen" className="mb-5 flex flex-wrap gap-5 border-b border-line">
        {tabs
          .filter(([, , show]) => show)
          .map(([href, label]) => (
            <Link key={href} href={href} className="border-b-2 border-transparent py-2 font-semibold no-underline hover:border-cyan">
              {label}
            </Link>
          ))}
      </nav>
      {children}
    </>
  );
}
