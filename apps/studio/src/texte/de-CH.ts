/** Texte der Oberfläche (Schweizer Hochdeutsch). */
export const T = {
  app: { name: "SolutionContent", footer: "SolutionContent · Phase 1 · Veröffentlichungen auf Kanälen folgen in Phase 2–4" },
  nav: { main: "Hauptnavigation", skip: "Zum Inhalt", logout: "Abmelden", soon: "in Vorbereitung" },
} as const;

export interface NavItem {
  href: string;
  label: string;
  /** Noch nicht verfügbar (Briefing §10.1): sichtbar, aber nicht als nutzbar dargestellt. */
  phase?: string;
  adminOnly?: boolean;
}

export const NAV: { group: string; items: NavItem[] }[] = [
  { group: "Übersicht", items: [{ href: "/", label: "Dashboard" }, { href: "#", label: "Redaktionskalender", phase: "Phase 4" }] },
  {
    group: "Erstellen",
    items: [
      { href: "/inhalte", label: "Content Studio" },
      { href: "/veranstaltungen", label: "Event Studio" },
      { href: "/medien", label: "Media Studio" },
      { href: "#", label: "Website Studio", phase: "Phase 2" },
    ],
  },
  {
    group: "Verbreiten",
    items: [
      { href: "#", label: "Social Media Studio", phase: "Phase 3" },
      { href: "#", label: "Newsletter Studio", phase: "Phase 4" },
      { href: "#", label: "Campaign Studio", phase: "Phase 4" },
    ],
  },
  { group: "Wissen & Auswertung", items: [{ href: "/wissen", label: "Wissensbasis" }, { href: "#", label: "Analytics", phase: "später" }] },
  { group: "Einstellungen", items: [{ href: "/einstellungen", label: "Einstellungen" }] },
];
