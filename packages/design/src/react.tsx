/**
 * Darstellung der Website im Design der Organisation. Wird von der öffentlichen
 * Website und von der Vorschau im Studio gleich verwendet (eine Quelle für beides).
 * Reine Server-Komponenten ohne JavaScript im Browser (Aufklappen mit <details>).
 */
import type { CSSProperties, ReactNode } from "react";
import type { Block, BlockContent, ImageRef } from "./blocks";
import { renderRichText } from "./richtext";
import { selectEvents, type NavNode, type SiteSnapshot, type SnapshotPage } from "./snapshot";

export interface RenderContext {
  site: SiteSnapshot["site"];
  media: SiteSnapshot["media"];
  events: SiteSnapshot["events"];
  now?: Date;
  /** Vorschau im Studio: Formulare deaktiviert, Hinweisbanner. */
  preview?: boolean;
}

function img(ctx: RenderContext, ref: ImageRef | undefined): { src: string; alt: string } | null {
  if (!ref) return null;
  if (ref.mediaId) {
    const m = ctx.media.find((x) => x.id === ref.mediaId);
    if (m) return { src: m.src, alt: ref.alt || m.alt };
  }
  return ref.src ? { src: ref.src, alt: ref.alt } : null;
}

function Rich({ source }: { source: string }) {
  return <div className="ah-rich" dangerouslySetInnerHTML={{ __html: renderRichText(source) }} />;
}

const fmt = (iso: string, tz: string) =>
  new Intl.DateTimeFormat("de-CH", { timeZone: tz, weekday: "long", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

function Section({ c, children, className = "" }: { c: { anchor: string; background: string }; children: ReactNode; className?: string }) {
  return (
    <section id={c.anchor || undefined} className={`ah-section ah-bg-${c.background} ${className}`}>
      <div className="ah-inner">{children}</div>
    </section>
  );
}

function Title({ text }: { text: string }) {
  return text ? <h2 className="ah-h2">{text}</h2> : null;
}

export function BlockView({ block, ctx }: { block: Block; ctx: RenderContext }) {
  switch (block.type) {
    case "splash": {
      const c = block.content as BlockContent<"splash">;
      return (
        <section className="ah-splash">
          <a href="/start/" className="ah-splash-link">
            <Logo large />
            {c.claim && <p className="ah-claim">{c.claim}</p>}
          </a>
        </section>
      );
    }
    case "hero-image": {
      const c = block.content as BlockContent<"hero-image">;
      const i = img(ctx, c.image);
      return i ? <img className="ah-hero" src={i.src} alt={i.alt} /> : null;
    }
    case "hero-slider": {
      const c = block.content as BlockContent<"hero-slider">;
      const images = c.images.map((r) => img(ctx, r)).filter((x): x is { src: string; alt: string } => Boolean(x));
      if (images.length === 0) return null;
      return (
        <div className="ah-slider" aria-label={c.caption || "Bilder"}>
          {images.map((i, n) => (
            <img key={n} src={i.src} alt={i.alt} loading={n === 0 ? "eager" : "lazy"} />
          ))}
        </div>
      );
    }
    case "text": {
      const c = block.content as BlockContent<"text">;
      return (
        <Section c={c}>
          <Title text={c.title} />
          <Rich source={c.body} />
        </Section>
      );
    }
    case "image-text": {
      const c = block.content as BlockContent<"image-text">;
      const i = img(ctx, c.image);
      return (
        <Section c={c} className={`ah-imagetext ah-img-${c.imagePosition}`}>
          {i && <img src={i.src} alt={i.alt} loading="lazy" />}
          <div>
            {c.title && <h3 className="ah-h3">{c.title}</h3>}
            <Rich source={c.body} />
          </div>
        </Section>
      );
    }
    case "accordion": {
      const c = block.content as BlockContent<"accordion">;
      return (
        <Section c={c}>
          <Title text={c.title} />
          {c.items.map((it, n) => (
            <details key={n} className="ah-acc">
              <summary>{it.title}</summary>
              <Rich source={it.body} />
            </details>
          ))}
        </Section>
      );
    }
    case "testimonials": {
      const c = block.content as BlockContent<"testimonials">;
      return (
        <Section c={c}>
          <Title text={c.title} />
          <div className="ah-quotes">
            {c.items.map((q, n) => (
              <figure key={n} className="ah-quote">
                <blockquote>{q.quote}</blockquote>
                <figcaption>
                  <strong>{q.name}</strong>
                  {q.role && <span>{q.role}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>
      );
    }
    case "gallery": {
      const c = block.content as BlockContent<"gallery">;
      const images = c.images.map((r) => img(ctx, r)).filter((x): x is { src: string; alt: string } => Boolean(x));
      return (
        <Section c={c}>
          <Title text={c.title} />
          <div className="ah-gallery">
            {images.map((i, n) => (
              <img key={n} src={i.src} alt={i.alt} loading="lazy" />
            ))}
          </div>
        </Section>
      );
    }
    case "teaser-tiles": {
      const c = block.content as BlockContent<"teaser-tiles">;
      return (
        <Section c={c}>
          <Title text={c.title} />
          <div className="ah-tiles">
            {c.items.map((t, n) => {
              const i = img(ctx, t.image);
              return (
                <a key={n} href={t.href || "#"} className="ah-tile">
                  {i && <img src={i.src} alt={i.alt} loading="lazy" />}
                  <span className="ah-tile-title">{t.title}</span>
                  {t.text && <span className="ah-tile-text">{t.text}</span>}
                </a>
              );
            })}
          </div>
        </Section>
      );
    }
    case "cta": {
      const c = block.content as BlockContent<"cta">;
      return (
        <Section c={c}>
          {c.text && <Rich source={c.text} />}
          {c.label && (
            <a className="ah-button" href={c.href || "#"}>
              {c.label}
            </a>
          )}
        </Section>
      );
    }
    case "downloads": {
      const c = block.content as BlockContent<"downloads">;
      return (
        <Section c={c}>
          <Title text={c.title} />
          <ul className="ah-downloads">
            {c.items.map((d, n) => {
              const m = d.mediaId ? ctx.media.find((x) => x.id === d.mediaId) : undefined;
              const href = m?.src ?? d.href;
              return href ? (
                <li key={n}>
                  <a href={href} className="ah-button">
                    {d.label || m?.filename}
                  </a>
                </li>
              ) : null;
            })}
          </ul>
        </Section>
      );
    }
    case "event-list": {
      const c = block.content as BlockContent<"event-list">;
      const list = selectEvents(ctx.events, c.mode, c.limit, ctx.now);
      return (
        <Section c={c}>
          <Title text={c.title} />
          {list.length === 0 ? (
            <p className="ah-empty">{c.emptyText || "Zurzeit sind keine Veranstaltungen angekündigt."}</p>
          ) : (
            <div className="ah-events">
              {list.map((e) => (
                <article key={e.slug} className="ah-event">
                  {e.image && <img src={e.image.src} alt={e.image.alt} loading="lazy" />}
                  <h3 className="ah-h3">{e.path ? <a href={e.path}>{e.title}</a> : e.title}</h3>
                  <p className="ah-event-meta">
                    {fmt(e.startsAt, ctx.site.timezone)}
                    {e.venue ? ` · ${e.venue}` : ""}
                  </p>
                  {e.shortDescription && <p>{e.shortDescription}</p>}
                  {c.mode === "upcoming" && e.ticketUrl && (
                    <a className="ah-link" href={e.ticketUrl} rel="noopener noreferrer">
                      Tickets
                    </a>
                  )}
                  {e.path && (
                    <a className="ah-link" href={e.path}>
                      mehr lesen
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}
        </Section>
      );
    }
    case "video": {
      const c = block.content as BlockContent<"video">;
      if (!c.youtubeId) return null;
      // Zwei-Klick-Lösung: Erst nach Klick wird YouTube geladen (Datenschutz).
      return (
        <Section c={c}>
          <Title text={c.title} />
          <a className="ah-video" href={`https://www.youtube-nocookie.com/watch?v=${c.youtubeId}`} rel="noopener noreferrer">
            <span>Video auf YouTube ansehen</span>
            <small>Beim Abspielen werden Daten an YouTube übermittelt.</small>
          </a>
        </Section>
      );
    }
    case "contact": {
      const c = block.content as BlockContent<"contact">;
      const k = ctx.site.contact;
      return (
        <Section c={c}>
          <Title text={c.title} />
          <p>
            {ctx.site.name}
            <br />
            {k.address}
            <br />
            {k.postalCode} {k.city}
          </p>
          <p>
            {k.phone && (
              <>
                T <a href={`tel:${k.phone.replace(/\s/g, "")}`}>{k.phone}</a>
                <br />
              </>
            )}
            {k.email && <a href={`mailto:${k.email}`}>{k.email}</a>}
          </p>
        </Section>
      );
    }
    case "form": {
      const c = block.content as BlockContent<"form">;
      return (
        <Section c={c}>
          <Title text={c.title} />
          {c.intro && <Rich source={c.intro} />}
          <form method="post" action={`/api/forms/${c.formKey}`} className="ah-form">
            {/* Spam-Schutz: verstecktes Feld und Zeitstempel */}
            <input type="text" name="website_url" tabIndex={-1} autoComplete="off" className="ah-hp" aria-hidden="true" />
            <input type="hidden" name="_t" value={String(Date.now())} />
            {c.fields.map((f, n) => {
              const name = `f${n}`;
              if (f.type === "textarea")
                return (
                  <label key={n}>
                    {f.label}
                    {f.required && " *"}
                    <textarea name={name} required={f.required} disabled={ctx.preview} />
                  </label>
                );
              if (f.type === "checkbox")
                return (
                  <label key={n} className="ah-check">
                    <input type="checkbox" name={name} disabled={ctx.preview} /> {f.label}
                  </label>
                );
              if (f.type === "select")
                return (
                  <label key={n}>
                    {f.label}
                    <select name={name} required={f.required} disabled={ctx.preview}>
                      {f.options.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </label>
                );
              return (
                <label key={n}>
                  {f.label}
                  {f.required && " *"}
                  <input type={f.type} name={name} required={f.required} disabled={ctx.preview} />
                </label>
              );
            })}
            <input type="hidden" name="_labels" value={JSON.stringify(c.fields.map((f) => f.label))} />
            <button className="ah-button" disabled={ctx.preview}>
              {c.submitLabel || "Senden"}
            </button>
          </form>
        </Section>
      );
    }
    case "newsletter-signup": {
      const c = block.content as BlockContent<"newsletter-signup">;
      return (
        <Section c={c}>
          <Title text={c.title || "Newsletter"} />
          {c.intro && <Rich source={c.intro} />}
          <form method="post" action="/api/newsletter" className="ah-form">
            <input type="text" name="website_url" tabIndex={-1} autoComplete="off" className="ah-hp" aria-hidden="true" />
            <label>
              Vorname
              <input name="firstName" disabled={ctx.preview} />
            </label>
            <label>
              Nachname
              <input name="lastName" disabled={ctx.preview} />
            </label>
            <label>
              E-Mail *
              <input name="email" type="email" required disabled={ctx.preview} />
            </label>
            <button className="ah-button" disabled={ctx.preview}>
              Anmelden
            </button>
          </form>
        </Section>
      );
    }
    case "divider":
      return <hr className="ah-divider" />;
    default:
      return null;
  }
}

function Logo({ large }: { large?: boolean }) {
  return (
    <span className={`ah-logo ${large ? "ah-logo-large" : ""}`} aria-label="Aarbergerhus Ligerz">
      <span className="ah-logo-main">Aarbergerhus</span>
      <span className="ah-logo-sub">Ligerz</span>
    </span>
  );
}

function Menu({ nav }: { nav: NavNode[] }) {
  return (
    <ul className="ah-menu">
      {nav.map((n) => (
        <li key={n.label}>
          <a href={n.href}>{n.label}</a>
          {n.children.length > 0 && (
            <ul>
              {n.children.map((c) => (
                <li key={c.label}>
                  <a href={c.href}>{c.label}</a>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

export function SiteLayout({ ctx, page, children }: { ctx: RenderContext; page: SnapshotPage; children: ReactNode }) {
  const k = ctx.site.contact;
  if (page.template === "splash") return <div className="ah-site">{children}</div>;
  return (
    <div className="ah-site">
      {ctx.preview && <div className="ah-preview-banner">Vorschau – nicht veröffentlicht</div>}
      <header className="ah-header">
        <nav className="ah-nav" aria-label="Hauptnavigation">
          <details className="ah-mobile-menu">
            <summary>Menü</summary>
            <Menu nav={ctx.site.nav} />
          </details>
          <div className="ah-desktop-menu">
            <Menu nav={ctx.site.nav} />
          </div>
        </nav>
        <div className="ah-band">
          <div className="ah-inner">
            <a href="/start/" className="ah-logo-link">
              <Logo />
            </a>
            <p className="ah-page-title">{page.title}</p>
          </div>
        </div>
      </header>
      <main id="inhalt">{children}</main>
      <footer className="ah-footer">
        <div className="ah-inner ah-footer-grid">
          <div>
            <Logo />
            <p className="ah-copy">© aarbergerhus.ch</p>
          </div>
          <p>
            {ctx.site.name}
            <br />
            {k.address}
            <br />
            {k.postalCode} {k.city}
          </p>
          <p>
            {k.phone && <>T {k.phone}</>}
            <br />
            {k.email && <a href={`mailto:${k.email}`}>{k.email}</a>}
          </p>
          <p>
            {ctx.site.footerNav.map((n) => (
              <span key={n.label}>
                <a href={n.href}>{n.label}</a>
                <br />
              </span>
            ))}
          </p>
          <p className="ah-footer-buttons">
            {k.email && (
              <a className="ah-button ah-button-outline" href={`mailto:${k.email}`}>
                Kontakt
              </a>
            )}
            <a className="ah-button ah-button-outline" href="/newsletter/">
              Newsletter
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

export function PageView({ ctx, page }: { ctx: RenderContext; page: SnapshotPage }) {
  return (
    <SiteLayout ctx={ctx} page={page}>
      {page.blocks.map((b, n) => (
        <BlockView key={n} block={b} ctx={ctx} />
      ))}
    </SiteLayout>
  );
}

export const siteStyle: CSSProperties = {};
