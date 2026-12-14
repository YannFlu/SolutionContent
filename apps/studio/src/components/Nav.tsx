"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV, T } from "@/texte/de-CH";

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label={T.nav.main} className="w-60 flex-none border-r border-line bg-white py-3 max-md:hidden">
      {NAV.map((g) => (
        <div key={g.group}>
          <div className="eyebrow px-5 pb-1 pt-4 text-[11px]">{g.group}</div>
          {g.items.map((i) => {
            if (i.phase)
              return (
                <span key={i.label} className="flex items-center justify-between px-5 py-2 text-[#9aa8b6]" aria-disabled="true">
                  {i.label}
                  <span className="rounded-full bg-surface-alt px-2 text-[10px]">{i.phase}</span>
                </span>
              );
            const active = i.href === "/" ? path === "/" : path.startsWith(i.href);
            return (
              <Link
                key={i.href}
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={`block border-l-[3px] px-5 py-2 text-ink no-underline hover:bg-surface-alt ${active ? "border-cyan bg-cyan-soft font-semibold" : "border-transparent"}`}
              >
                {i.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
