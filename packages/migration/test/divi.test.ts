import { describe, expect, it } from "vitest";
import { htmlToText, nearestBackground, parseDiviPage, parseEventDate, sectionColors } from "../src/divi";
import { parse } from "node-html-parser";

const PAGE = `<html><head><title>Angebot | Aarbergerhus Ligerz</title><style>.et_pb_section_1.et_pb_section{background-color:#778535!important}</style></head><body>
<div class="et-l et-l--post">
 <div class="et_pb_section et_pb_section_0"><div class="et_pb_module et_pb_image et_pb_image_0"><img src="https://www.aarbergerhus.ch/wp-content/uploads/Logo-Aarbergerhus-Vektor-Schwarz.png"></div></div>
 <div id="tagungen" class="et_pb_section et_pb_section_1">
  <div class="et_pb_module et_pb_text et_pb_text_0"><div class="et_pb_text_inner"><h2>Tagungen und Seminare</h2><p>Räume für <strong>Seminare</strong>.<br>Mit <a href="https://www.aarbergerhus.ch/angebot/">Angebot</a></p><ul><li>Plenarraum (80 m2)</li><li>drei Räume</li></ul></div></div>
  <div class="et_pb_module et_pb_toggle et_pb_toggle_0"><h5 class="et_pb_toggle_title">Pro Patria</h5><div class="et_pb_toggle_content"><p>Saal</p></div></div>
  <div class="et_pb_module et_pb_toggle et_pb_toggle_1"><h5 class="et_pb_toggle_title">Esssaal</h5><div class="et_pb_toggle_content"><p>40 Personen</p></div></div>
  <div class="et_pb_module et_pb_image et_pb_image_1"><img src="https://www.aarbergerhus.ch/wp-content/uploads/2023/07/Haus-300x200.jpg" alt="Haus"></div>
  <div class="et_pb_module et_pb_text et_pb_text_1"><div class="et_pb_text_inner"><p>Text neben Bild</p></div></div>
  <div class="et_pb_module et_pb_wunder_0">Unbekannt</div>
 </div>
</div></body></html>`;

describe("Divi-Migration", () => {
  it("übersetzt Sektionen und Module in Blöcke", () => {
    const r = parseDiviPage(PAGE, "", "long-page");
    expect(r.title).toBe("Angebot");
    expect(r.blocks.map((b) => b.type)).toEqual(["text", "accordion", "image-text"]);
    expect(r.blocks[0]?.content).toMatchObject({ title: "Tagungen und Seminare", background: "olive", anchor: "tagungen" });
    expect((r.blocks[0]?.content as { body: string }).body).toBe("Räume für **Seminare**.\nMit [Angebot](/angebot/)\n\n- Plenarraum (80 m2)\n- drei Räume");
    expect((r.blocks[1]?.content as { items: unknown[] }).items).toHaveLength(2);
    expect(r.blocks[2]?.content).toMatchObject({ image: { src: "https://www.aarbergerhus.ch/wp-content/uploads/2023/07/Haus.jpg", alt: "Haus" }, anchor: "" });
    expect(r.unknownModules).toEqual(["wunder"]);
  });

  it("filtert Blöcke, die die Vorlage nicht erlaubt", () => {
    const r = parseDiviPage(PAGE, "", "legal");
    expect(r.blocks.map((b) => b.type)).toEqual(["text"]);
    expect(r.skippedBlocks).toEqual(expect.arrayContaining(["accordion", "image-text"]));
  });

  it("Farben, Daten, Text", () => {
    expect(nearestBackground("#B53B4A")).toBe("bordeaux");
    expect(nearestBackground("#123456")).toBe("none");
    expect(sectionColors(".et_pb_section_3.et_pb_section{background-color:#ebc378!important}").get(3)).toBe("gold");
    expect(parseEventDate("Tour 2026\nFreitag 13.02.26 19:30")).toEqual({ date: "2026-02-13", time: "19:30" });
    expect(parseEventDate("Sonntag, 7. Juli 2024, 17 Uhr")).toEqual({ date: "2024-07-07", time: "17:00" });
    expect(parseEventDate("ohne Datum")).toBeNull();
    expect(htmlToText(parse("<p>a&nbsp;b</p><script>x</script>"))).toBe("a b");
  });
});

describe("Divi-Migration – Sonderfälle", () => {
  it("lässt leere Überschriften weg und entfernt Links aus Titeln", () => {
    const html = `<html><body><div class="et-l et-l--post"><div class="et_pb_section et_pb_section_1"><div class="et_pb_module et_pb_text et_pb_text_0"><div class="et_pb_text_inner"><h2><a href="https://www.aarbergerhus.ch/ueber-uns/">über uns</a></h2><h3><br></h3><p>Text</p></div></div></div></div></body></html>`;
    const r = parseDiviPage(html, "", "long-page");
    expect(r.blocks[0]?.content).toMatchObject({ title: "über uns", body: "Text" });
  });
});
