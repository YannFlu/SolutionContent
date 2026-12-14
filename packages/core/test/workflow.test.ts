import { describe, expect, it } from "vitest";
import { can, contentTransitions, eventTransitions, formatLocalInput, isUpcoming, lineDiff, localToUtc, mayApprove, nextContentStatus, nextEventStatus } from "../src";

describe("Rechte", () => {
  it("Viewer darf nichts schreiben, Rollen sind kombinierbar", () => {
    expect(can(["viewer"], "content.create")).toBe(false);
    expect(can(["editor"], "content.approve")).toBe(false);
    expect(can(["editor", "publisher"], "content.approve")).toBe(true);
    expect(can(["publisher"], "content.create")).toBe(false);
    expect(can(["administrator"], "users.manage")).toBe(true);
  });
});

describe("Content-Lifecycle", () => {
  it("erlaubt nur gültige Übergänge", () => {
    expect(nextContentStatus("draft", "submit")).toBe("in_review");
    expect(nextContentStatus("in_review", "approve")).toBe("approved");
    expect(nextContentStatus("in_review", "reject")).toBe("draft");
    expect(nextContentStatus("draft", "approve")).toBeNull();
    expect(nextContentStatus("archived", "submit")).toBeNull();
    expect(contentTransitions("approved")).toEqual(["archive", "reopen"]);
  });

  it("Vier-Augen-Prinzip", () => {
    expect(mayApprove({ requireFourEyes: true, submittedBy: "a", approver: "a" })).toBe(false);
    expect(mayApprove({ requireFourEyes: true, submittedBy: "a", approver: "b" })).toBe(true);
    expect(mayApprove({ requireFourEyes: false, submittedBy: "a", approver: "a" })).toBe(true);
  });
});

describe("Event-Lifecycle", () => {
  it("Übergänge und Agenda", () => {
    expect(nextEventStatus("draft", "approve")).toBe("approved");
    expect(nextEventStatus("completed", "approve")).toBeNull();
    expect(eventTransitions("cancelled")).toEqual(["archive", "reopen"]);
    const now = new Date("2027-01-10T12:00:00Z");
    expect(isUpcoming({ startsAt: new Date("2027-01-15T18:30:00Z"), endsAt: null, status: "approved" }, now)).toBe(true);
    expect(isUpcoming({ startsAt: new Date("2027-01-05T18:30:00Z"), endsAt: null, status: "approved" }, now)).toBe(false);
    expect(isUpcoming({ startsAt: new Date("2027-01-15T18:30:00Z"), endsAt: null, status: "cancelled" }, now)).toBe(false);
  });
});

describe("Zeitzone Europe/Zurich", () => {
  it("rechnet Winter- und Sommerzeit korrekt um", () => {
    expect(localToUtc("2027-01-15T19:30").toISOString()).toBe("2027-01-15T18:30:00.000Z");
    expect(localToUtc("2027-07-11T17:00").toISOString()).toBe("2027-07-11T15:00:00.000Z");
    expect(formatLocalInput(new Date("2027-07-11T15:00:00Z"))).toBe("2027-07-11T17:00");
  });

  it("weist nicht existierende Ortszeit ab (Umstellung am 28.03.2027)", () => {
    expect(() => localToUtc("2027-03-28T02:30")).toThrow(/Sommerzeit/);
  });

  it("wählt bei doppelter Ortszeit (31.10.2027, 02:30) die frühere", () => {
    expect(localToUtc("2027-10-31T02:30").toISOString()).toBe("2027-10-31T00:30:00.000Z");
  });
});

describe("Vergleich", () => {
  it("zeigt entfernte und neue Zeilen", () => {
    expect(lineDiff("a\nb\nc", "a\nB\nc")).toEqual([
      { kind: "same", text: "a" },
      { kind: "removed", text: "b" },
      { kind: "added", text: "B" },
      { kind: "same", text: "c" },
    ]);
  });
});
