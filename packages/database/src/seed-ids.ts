/** Feste IDs der Beispieldaten (für Tests und Demo-Anleitungen). Alle Personen sind fiktiv. */
export const SEED = {
  org: {
    aarbergerhus: "0b7e0a1c-0000-4000-8000-000000000001",
    musterverein: "0b7e0a1c-0000-4000-8000-000000000002",
  },
  user: {
    /** Editor */
    anna: "0b7e0a1c-0000-4000-8000-000000000101",
    /** Editor + Publisher */
    beat: "0b7e0a1c-0000-4000-8000-000000000102",
    /** Administrator + Publisher */
    claudia: "0b7e0a1c-0000-4000-8000-000000000103",
    /** Viewer */
    daniel: "0b7e0a1c-0000-4000-8000-000000000104",
    /** Editor beim Musterverein (andere Organisation) */
    eva: "0b7e0a1c-0000-4000-8000-000000000105",
    /** deaktiviert */
    fritz: "0b7e0a1c-0000-4000-8000-000000000106",
  },
  content: {
    award: "0b7e0a1c-0000-4000-8000-000000000201",
    tagung: "0b7e0a1c-0000-4000-8000-000000000202",
    vereinNews: "0b7e0a1c-0000-4000-8000-000000000203",
  },
  website: {
    aarbergerhus: "0b7e0a1c-0000-4000-8000-000000000401",
    musterverein: "0b7e0a1c-0000-4000-8000-000000000402",
  },
  event: {
    ostwind: "0b7e0a1c-0000-4000-8000-000000000301",
    singwoche: "0b7e0a1c-0000-4000-8000-000000000302",
    jazzTour: "0b7e0a1c-0000-4000-8000-000000000303",
  },
} as const;

export const SEED_EMAIL = {
  anna: "anna.muster@aarbergerhus.example",
  beat: "beat.beispiel@aarbergerhus.example",
  claudia: "claudia.test@aarbergerhus.example",
  daniel: "daniel.leser@aarbergerhus.example",
  eva: "eva.verein@musterverein.example",
  fritz: "fritz.alt@aarbergerhus.example",
} as const;
