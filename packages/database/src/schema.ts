/**
 * Datenbankschema Phase 1 (Briefing §24, docs/DATA_MODEL.md).
 * Jede organisationsbezogene Tabelle hat `organization_id`; die Trennung
 * erzwingt Row Level Security (drizzle/0001_rls.sql).
 * Spätere Phasen ergänzen Website-, Kanal- und Newsletter-Tabellen.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  foreignKey,
  index,
  inet,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().default(sql`gen_random_uuid()`);
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

// --- Organisation und Zugriff -------------------------------------------------

export const organizationStatus = pgEnum("organization_status", ["active", "deactivated"]);

export const organization = pgTable("organization", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  legalName: text("legal_name"),
  timezone: text("timezone").notNull().default("Europe/Zurich"),
  locale: text("locale").notNull().default("de-CH"),
  status: organizationStatus("status").notNull().default("active"),
  /** Monatliches KI-Budget in CHF; 0 = KI gesperrt. */
  aiMonthlyBudgetChf: numeric("ai_monthly_budget_chf", { precision: 10, scale: 2 }).notNull().default("50"),
  /** Vier-Augen-Prinzip: Freigabe nicht durch die Person, die eingereicht hat. */
  requireFourEyes: boolean("require_four_eyes").notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const workspace = pgTable(
  "workspace",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull().references(() => organization.id),
    name: text("name").notNull(),
    isDefault: boolean("is_default").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("workspace_org_idx").on(t.organizationId)],
);

export const userStatus = pgEnum("user_status", ["active", "deactivated"]);

/** Person, organisationsübergreifend. Tabellenname `app_user`, weil `user` reserviert ist. */
export const appUser = pgTable("app_user", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  entraOid: text("entra_oid").unique(),
  status: userStatus("status").notNull().default("active"),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const membershipStatus = pgEnum("membership_status", ["invited", "active", "deactivated"]);

export const membership = pgTable(
  "membership",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull().references(() => organization.id),
    userId: uuid("user_id").notNull().references(() => appUser.id),
    status: membershipStatus("status").notNull().default("active"),
    invitedBy: uuid("invited_by").references(() => appUser.id),
    createdAt: createdAt(),
  },
  (t) => [unique("membership_user_org_uq").on(t.userId, t.organizationId), unique("membership_id_org_uq").on(t.id, t.organizationId)],
);

export const roleKey = pgEnum("role_key", ["administrator", "editor", "publisher", "viewer"]);
export type RoleKey = (typeof roleKey.enumValues)[number];

/** Kombinierbare Rollen pro Mitgliedschaft (Briefing §27). */
export const membershipRole = pgTable(
  "membership_role",
  {
    membershipId: uuid("membership_id").notNull(),
    organizationId: uuid("organization_id").notNull(),
    role: roleKey("role").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.membershipId, t.role] }),
    foreignKey({ columns: [t.membershipId, t.organizationId], foreignColumns: [membership.id, membership.organizationId] }).onDelete("cascade"),
  ],
);

/** Corporate Design (Verweis auf die Design Registry) und Tonalität für die KI. */
export const brandProfile = pgTable("brand_profile", {
  organizationId: uuid("organization_id").primaryKey().references(() => organization.id),
  designPackage: text("design_package").notNull(),
  toneOfVoice: text("tone_of_voice").notNull().default(""),
  doList: text("do_list").array().notNull().default(sql`'{}'::text[]`),
  dontList: text("dont_list").array().notNull().default(sql`'{}'::text[]`),
  defaultHashtags: text("default_hashtags").array().notNull().default(sql`'{}'::text[]`),
  /** Zentrale Kontaktdaten (Single Source für Kontaktblöcke und Footer). */
  contact: jsonb("contact").$type<ContactData>().notNull().default({}),
  updatedAt: updatedAt(),
});

export interface ContactData {
  address?: string;
  postalCode?: string;
  city?: string;
  phone?: string;
  email?: string;
  website?: string;
}

// --- Inhalte -------------------------------------------------------------------

export const contentType = pgEnum("content_type", [
  "website_page",
  "news",
  "event",
  "offer",
  "review",
  "press_release",
  "social_post",
  "newsletter_item",
  "campaign",
  "info",
  "document",
]);
export type ContentType = (typeof contentType.enumValues)[number];

export const contentStatus = pgEnum("content_status", [
  "draft",
  "in_review",
  "approved",
  "scheduled",
  "publishing",
  "published",
  "partially_published",
  "failed",
  "archived",
]);
export type ContentStatus = (typeof contentStatus.enumValues)[number];

export const contentSource = pgEnum("content_source", ["manual", "ai", "migration", "duplicate"]);

export const contentItem = pgTable(
  "content_item",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull().references(() => organization.id),
    type: contentType("type").notNull(),
    title: text("title").notNull(),
    status: contentStatus("status").notNull().default("draft"),
    ownerId: uuid("owner_id").references(() => appUser.id),
    /** Arbeitsstand (Autosave), noch keine Version. */
    workingBody: text("working_body").notNull().default(""),
    workingSummary: text("working_summary").notNull().default(""),
    currentVersionId: uuid("current_version_id"),
    eventId: uuid("event_id"),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    locale: text("locale").notNull().default("de-CH"),
    submittedBy: uuid("submitted_by").references(() => appUser.id),
    createdBy: uuid("created_by").references(() => appUser.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (t) => [
    unique("content_item_id_org_uq").on(t.id, t.organizationId),
    index("content_item_list_idx").on(t.organizationId, t.type, t.status, t.updatedAt),
  ],
);

/** Unveränderliche Version eines Inhalts. */
export const contentVersion = pgTable(
  "content_version",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull(),
    contentItemId: uuid("content_item_id").notNull(),
    number: integer("number").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    summary: text("summary").notNull().default(""),
    source: contentSource("source").notNull().default("manual"),
    aiExecutionId: uuid("ai_execution_id"),
    /** Von der KI gemeldete fehlende Fakten (Platzhalter). */
    missingFacts: text("missing_facts").array().notNull().default(sql`'{}'::text[]`),
    changeNote: text("change_note"),
    createdBy: uuid("created_by").references(() => appUser.id),
    createdAt: createdAt(),
  },
  (t) => [
    unique("content_version_number_uq").on(t.contentItemId, t.number),
    foreignKey({ columns: [t.contentItemId, t.organizationId], foreignColumns: [contentItem.id, contentItem.organizationId] }),
  ],
);

// --- Veranstaltungen ---------------------------------------------------------

export const eventStatus = pgEnum("event_status", [
  "draft",
  "in_progress",
  "approved",
  "scheduled",
  "published",
  "sold_out",
  "cancelled",
  "completed",
  "archived",
]);
export type EventStatus = (typeof eventStatus.enumValues)[number];

export const event = pgTable(
  "event",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull().references(() => organization.id),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    eventType: text("event_type").notNull().default("Konzert"),
    description: text("description").notNull().default(""),
    shortDescription: text("short_description").notNull().default(""),
    organizer: text("organizer"),
    artists: text("artists").array().notNull().default(sql`'{}'::text[]`),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    venue: text("venue"),
    priceText: text("price_text"),
    priceAmount: numeric("price_amount", { precision: 10, scale: 2 }),
    currency: text("currency").notNull().default("CHF"),
    ticketUrl: text("ticket_url"),
    registrationUrl: text("registration_url"),
    capacity: integer("capacity"),
    contactPerson: text("contact_person"),
    mainImageId: uuid("main_image_id"),
    status: eventStatus("status").notNull().default("draft"),
    publishAt: timestamp("publish_at", { withTimezone: true }),
    audiences: text("audiences").array().notNull().default(sql`'{}'::text[]`),
    channels: text("channels").array().notNull().default(sql`'{}'::text[]`),
    createdBy: uuid("created_by").references(() => appUser.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("event_slug_uq").on(t.organizationId, t.slug),
    unique("event_id_org_uq").on(t.id, t.organizationId),
    index("event_starts_idx").on(t.organizationId, t.startsAt),
  ],
);

// --- Medien ----------------------------------------------------------------------

export const mediaKind = pgEnum("media_kind", ["image", "video", "document", "logo"]);

export const mediaAsset = pgTable(
  "media_asset",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull().references(() => organization.id),
    kind: mediaKind("kind").notNull(),
    storageKey: text("storage_key").notNull(),
    filename: text("filename").notNull(),
    mime: text("mime").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    sha256: text("sha256").notNull(),
    width: integer("width"),
    height: integer("height"),
    altText: text("alt_text").notNull().default(""),
    title: text("title").notNull().default(""),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    photographer: text("photographer"),
    copyright: text("copyright"),
    license: text("license"),
    rightsExpireAt: timestamp("rights_expire_at", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => appUser.id),
    createdAt: createdAt(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (t) => [index("media_asset_sha_idx").on(t.organizationId, t.sha256)],
);

// --- Wissensbasis und KI ------------------------------------------------------------

export const knowledgeStatus = pgEnum("knowledge_status", ["draft", "approved"]);

export const knowledgeEntry = pgTable(
  "knowledge_entry",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull().references(() => organization.id),
    area: text("area").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    sourceNote: text("source_note"),
    validFrom: timestamp("valid_from", { withTimezone: true }),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    status: knowledgeStatus("status").notNull().default("draft"),
    version: integer("version").notNull().default(1),
    createdBy: uuid("created_by").references(() => appUser.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("knowledge_entry_area_idx").on(t.organizationId, t.area)],
);

export const aiExecutionStatus = pgEnum("ai_execution_status", ["ok", "error", "rejected", "blocked"]);

export const aiExecution = pgTable(
  "ai_execution",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull().references(() => organization.id),
    userId: uuid("user_id").notNull().references(() => appUser.id),
    task: text("task").notNull(),
    promptVersion: integer("prompt_version").notNull(),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    costChf: numeric("cost_chf", { precision: 10, scale: 4 }).notNull().default("0"),
    durationMs: integer("duration_ms").notNull().default(0),
    status: aiExecutionStatus("status").notNull(),
    knowledgeEntryIds: uuid("knowledge_entry_ids").array().notNull().default(sql`'{}'::uuid[]`),
    output: jsonb("output"),
    errorMessage: text("error_message"),
    createdAt: createdAt(),
  },
  (t) => [index("ai_execution_month_idx").on(t.organizationId, t.createdAt)],
);

// --- Workflow und Betrieb -------------------------------------------------------------

export const approvalDecision = pgEnum("approval_decision", ["approved", "rejected"]);

export const approval = pgTable("approval", {
  id: id(),
  organizationId: uuid("organization_id").notNull().references(() => organization.id),
  subjectType: text("subject_type").notNull(),
  subjectId: uuid("subject_id").notNull(),
  requestedBy: uuid("requested_by").references(() => appUser.id),
  decidedBy: uuid("decided_by").notNull().references(() => appUser.id),
  decision: approvalDecision("decision").notNull(),
  comment: text("comment"),
  decidedAt: createdAt(),
});

export const notification = pgTable(
  "notification",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull().references(() => organization.id),
    userId: uuid("user_id").notNull().references(() => appUser.id),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    link: text("link"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("notification_user_idx").on(t.userId, t.readAt)],
);

export const actorType = pgEnum("actor_type", ["user", "system", "ai"]);

/** Nur anfügen. UPDATE, DELETE und TRUNCATE verhindert ein Trigger. */
export const auditLog = pgTable(
  "audit_log",
  {
    id: id(),
    organizationId: uuid("organization_id").references(() => organization.id),
    userId: uuid("user_id").references(() => appUser.id),
    actorType: actorType("actor_type").notNull().default("user"),
    action: text("action").notNull(),
    objectType: text("object_type"),
    objectId: uuid("object_id"),
    before: jsonb("before"),
    after: jsonb("after"),
    ip: inet("ip"),
    createdAt: createdAt(),
  },
  (t) => [index("audit_log_org_idx").on(t.organizationId, t.createdAt), index("audit_log_object_idx").on(t.objectType, t.objectId)],
);

// --- Typen ------------------------------------------------------------------------------

export type Organization = typeof organization.$inferSelect;
export type AppUser = typeof appUser.$inferSelect;
export type Membership = typeof membership.$inferSelect;
export type BrandProfile = typeof brandProfile.$inferSelect;
export type ContentItem = typeof contentItem.$inferSelect;
export type ContentVersion = typeof contentVersion.$inferSelect;
export type Event = typeof event.$inferSelect;
export type MediaAsset = typeof mediaAsset.$inferSelect;
export type KnowledgeEntry = typeof knowledgeEntry.$inferSelect;
export type AiExecution = typeof aiExecution.$inferSelect;
export type AuditLogEntry = typeof auditLog.$inferSelect;
export type Approval = typeof approval.$inferSelect;
export type Notification = typeof notification.$inferSelect;

// --- Website (Phase 2) -------------------------------------------------------------------

export const website = pgTable(
  "website",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull().references(() => organization.id),
    name: text("name").notNull(),
    /** Öffentliche Adresse, z. B. https://www.aarbergerhus.ch */
    baseUrl: text("base_url").notNull(),
    /** Paket der Design Registry (packages/design), z. B. «aarbergerhus». */
    designPackage: text("design_package").notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique("website_id_org_uq").on(t.id, t.organizationId)],
);

export const pageVisibility = pgEnum("page_visibility", ["visible", "hidden"]);
export const pageVersionStatus = pgEnum("page_version_status", ["draft", "in_review", "approved", "published", "superseded"]);
export type PageVersionStatus = (typeof pageVersionStatus.enumValues)[number];

/** Seite mit stabiler Identität und URL. Inhalte stehen in Versionen. */
export const websitePage = pgTable(
  "website_page",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull(),
    websiteId: uuid("website_id").notNull(),
    path: text("path").notNull(),
    template: text("template").notNull(),
    visibility: pageVisibility("visibility").notNull().default("visible"),
    /** Arbeitsversion (Entwurf) und zuletzt veröffentlichte Version. */
    draftVersionId: uuid("draft_version_id"),
    publishedVersionId: uuid("published_version_id"),
    sort: integer("sort").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("website_page_path_uq").on(t.websiteId, t.path),
    unique("website_page_id_org_uq").on(t.id, t.organizationId),
    foreignKey({ columns: [t.websiteId, t.organizationId], foreignColumns: [website.id, website.organizationId] }),
  ],
);

export interface PageSeo {
  title?: string;
  description?: string;
  ogImageId?: string;
  noindex?: boolean;
}

export const pageVersion = pgTable(
  "page_version",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull(),
    pageId: uuid("page_id").notNull(),
    number: integer("number").notNull(),
    title: text("title").notNull(),
    seo: jsonb("seo").$type<PageSeo>().notNull().default({}),
    status: pageVersionStatus("status").notNull().default("draft"),
    source: contentSource("source").notNull().default("manual"),
    changeNote: text("change_note"),
    submittedBy: uuid("submitted_by").references(() => appUser.id),
    createdBy: uuid("created_by").references(() => appUser.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("page_version_number_uq").on(t.pageId, t.number),
    unique("page_version_id_org_uq").on(t.id, t.organizationId),
    foreignKey({ columns: [t.pageId, t.organizationId], foreignColumns: [websitePage.id, websitePage.organizationId] }),
  ],
);

/** Block einer Seitenversion. `content` ist gegen das Block-Schema der Design Registry validiert. */
export const pageBlock = pgTable(
  "page_block",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull(),
    pageVersionId: uuid("page_version_id").notNull(),
    sort: integer("sort").notNull(),
    type: text("type").notNull(),
    content: jsonb("content").$type<Record<string, unknown>>().notNull(),
  },
  (t) => [
    index("page_block_version_idx").on(t.pageVersionId, t.sort),
    foreignKey({ columns: [t.pageVersionId, t.organizationId], foreignColumns: [pageVersion.id, pageVersion.organizationId] }).onDelete("cascade"),
  ],
);

export const navigationMenu = pgEnum("navigation_menu", ["main", "footer"]);

export const navigationItem = pgTable(
  "navigation_item",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull(),
    websiteId: uuid("website_id").notNull(),
    menu: navigationMenu("menu").notNull().default("main"),
    parentId: uuid("parent_id"),
    label: text("label").notNull(),
    /** Interner Pfad (mit optionaler Sprungmarke) oder externe https-Adresse. */
    href: text("href").notNull(),
    sort: integer("sort").notNull().default(0),
    visible: boolean("visible").notNull().default(true),
  },
  (t) => [foreignKey({ columns: [t.websiteId, t.organizationId], foreignColumns: [website.id, website.organizationId] })],
);

export const redirect = pgTable(
  "redirect",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull(),
    websiteId: uuid("website_id").notNull(),
    fromPath: text("from_path").notNull(),
    toPath: text("to_path").notNull(),
    statusCode: integer("status_code").notNull().default(301),
    source: text("source").notNull().default("manual"),
  },
  (t) => [
    unique("redirect_from_uq").on(t.websiteId, t.fromPath),
    foreignKey({ columns: [t.websiteId, t.organizationId], foreignColumns: [website.id, website.organizationId] }),
  ],
);

/** Veröffentlichter, unveränderlicher Stand der Website (Snapshot im Objektspeicher). */
export const websiteRelease = pgTable(
  "website_release",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull(),
    websiteId: uuid("website_id").notNull(),
    number: integer("number").notNull(),
    storagePrefix: text("storage_prefix").notNull(),
    pageCount: integer("page_count").notNull(),
    isCurrent: boolean("is_current").notNull().default(false),
    publishedBy: uuid("published_by").references(() => appUser.id),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [
    unique("website_release_number_uq").on(t.websiteId, t.number),
    foreignKey({ columns: [t.websiteId, t.organizationId], foreignColumns: [website.id, website.organizationId] }),
  ],
);

// --- Publikationsaufträge (Outbox) ---------------------------------------------------------

export const jobStatus = pgEnum("job_status", ["pending", "running", "done", "failed", "cancelled"]);
export type JobStatus = (typeof jobStatus.enumValues)[number];

/**
 * Auftrag an den Worker (Outbox). Entsteht in derselben Transaktion wie die
 * Freigabe bzw. Planung. Der Worker arbeitet ihn mit FOR UPDATE SKIP LOCKED ab.
 */
export const publicationJob = pgTable(
  "publication_job",
  {
    id: id(),
    organizationId: uuid("organization_id").notNull().references(() => organization.id),
    kind: text("kind").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    /** Fälligkeit (UTC). Planung in Europe/Zurich wird vor dem Speichern umgerechnet. */
    runAt: timestamp("run_at", { withTimezone: true }).notNull().defaultNow(),
    status: jobStatus("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    lastError: text("last_error"),
    result: jsonb("result"),
    createdBy: uuid("created_by").notNull().references(() => appUser.id),
    createdAt: createdAt(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [index("publication_job_due_idx").on(t.status, t.runAt)],
);

export type Website = typeof website.$inferSelect;
export type WebsitePage = typeof websitePage.$inferSelect;
export type PageVersion = typeof pageVersion.$inferSelect;
export type PageBlockRow = typeof pageBlock.$inferSelect;
export type NavigationItem = typeof navigationItem.$inferSelect;
export type Redirect = typeof redirect.$inferSelect;
export type WebsiteRelease = typeof websiteRelease.$inferSelect;
export type PublicationJob = typeof publicationJob.$inferSelect;
