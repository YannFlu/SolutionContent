import { describe, expect, it } from "vitest";
import { looksLikeSpam } from "./forms";

describe("Spam-Schutz", () => {
  it("erkennt ausgefüllte Honeypots und zu schnelle Formulare", () => {
    const f = (hp: string, t: number) => {
      const d = new FormData();
      d.set("website_url", hp);
      d.set("_t", String(t));
      return d;
    };
    const now = 1_000_000;
    expect(looksLikeSpam(f("http://spam", now - 10_000), now)).toBe(true);
    expect(looksLikeSpam(f("", now - 1000), now)).toBe(true);
    expect(looksLikeSpam(f("", now - 10_000), now)).toBe(false);
  });
});
