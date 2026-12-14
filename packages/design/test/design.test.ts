import { describe, expect, it } from "vitest";
import { allowedBlocks, emptyBlock, parseBlock, plainText, renderRichText, selectEvents, type SnapshotEvent } from "../src";

describe("Rich Text", () => {
  it("maskiert HTML und erlaubt nur die vorgesehenen Auszeichnungen", () => {
    expect(renderRichText('<script>alert(1)</script> **fett**')).toBe("<p>&lt;script&gt;alert(1)&lt;/script&gt; <strong>fett</strong></p>");
    expect(renderRichText("[Mail](mailto:info@aarbergerhus.ch)")).toBe('<p><a href="mailto:info@aarbergerhus.ch">Mail</a></p>');
    expect(renderRichText("[böse](javascript:alert(1))")).not.toContain("href");
    expect(renderRichText("- eins\n- zwei")).toBe("<ul><li>eins</li><li>zwei</li></ul>");
    expect(renderRichText("### Titel\n\nText")).toBe("<h3>Titel</h3><p>Text</p>");
    expect(plainText("**A** [B](https://x.example)")).toBe("A B");
  });
});

describe("Blöcke (Design Lock)", () => {
  it("lässt nur Felder des Schemas zu und füllt Standardwerte", () => {
    const b = parseBlock("text", { title: "Kultur", body: "x", color: "#ff0000", style: "font-size:99px" });
    expect(b.content).toEqual({ anchor: "", background: "none", title: "Kultur", body: "x" });
    expect(() => parseBlock("text", { background: "pink" })).toThrow();
    expect(() => parseBlock("html", {})).toThrow(/Unbekannter Blocktyp/);
    expect(() => parseBlock("cta", { label: "x", href: "javascript:alert(1)" })).toThrow();
    expect(emptyBlock("accordion").content).toMatchObject({ items: [] });
    expect(allowedBlocks("legal")).toEqual(["text", "divider"]);
  });
});

describe("Agenda", () => {
  const ev = (slug: string, startsAt: string, status = "published"): SnapshotEvent => ({ slug, title: slug, eventType: "Konzert", startsAt, endsAt: null, venue: null, shortDescription: "", priceText: null, ticketUrl: null, status, path: null, image: null });
  it("trennt kommende und vergangene Veranstaltungen zur Anzeigezeit", () => {
    const events = [ev("a", "2027-01-15T18:30:00Z"), ev("b", "2026-11-01T18:30:00Z"), ev("c", "2027-02-01T18:30:00Z", "cancelled")];
    const now = new Date("2027-01-01T00:00:00Z");
    expect(selectEvents(events, "upcoming", 10, now).map((e) => e.slug)).toEqual(["a"]);
    expect(selectEvents(events, "past", 10, now).map((e) => e.slug)).toEqual(["c", "b"]);
  });
});

describe("Rich Text – Zwischentitel ohne Leerzeile", () => {
  it("erkennt ### auch mitten im Text", () => {
    expect(renderRichText("Einleitung\n### Infrastruktur\nText")).toBe("<p>Einleitung</p><h3>Infrastruktur</h3><p>Text</p>");
  });
});
