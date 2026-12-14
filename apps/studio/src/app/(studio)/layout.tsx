import type { ReactNode } from "react";
import { signOut } from "@/auth";
import { Nav } from "@/components/Nav";
import { OrgSwitch } from "@/components/OrgSwitch";
import { requireSession } from "@/lib/session";
import { ROLE_LABEL } from "@solutioncontent/core";
import { T } from "@/texte/de-CH";

export const dynamic = "force-dynamic";

export default async function StudioLayout({ children }: { children: ReactNode }) {
  const { ws } = await requireSession();
  async function logout() {
    "use server";
    await signOut({ redirectTo: "/anmelden" });
  }
  const roles = ws.roles.map((r) => ROLE_LABEL[r as keyof typeof ROLE_LABEL] ?? r).join(" · ");
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#inhalt" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-white focus:p-2">
        {T.nav.skip}
      </a>
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 bg-navy px-5 py-3 text-white">
        <span className="font-display text-lg font-semibold">{T.app.name}</span>
        <OrgSwitch current={ws.organization.organizationId} options={ws.memberships.map((m) => ({ id: m.organizationId, name: m.name }))} />
        <span className="grow" />
        <span className="text-sm text-on-navy-muted" data-testid="signed-in-as">
          {ws.userName} · {roles}
        </span>
        <form action={logout}>
          <button className="min-h-9 rounded-sm border border-on-navy-muted px-3 text-sm font-semibold text-white hover:bg-navy-deep">{T.nav.logout}</button>
        </form>
      </header>
      <div className="flex grow">
        <Nav />
        <main id="inhalt" className="min-w-0 grow p-6 md:p-8">
          {children}
        </main>
      </div>
      <footer className="border-t border-line bg-white px-6 py-3 text-xs text-ink-muted">{T.app.footer}</footer>
    </div>
  );
}
