import { expect, test } from "@playwright/test";
import { login, unique } from "./helpers";

test("Anmeldung zeigt Dashboard mit Rollen", async ({ page }) => {
  await login(page, "beat");
  await expect(page.getByTestId("signed-in-as")).toContainText("Beat Beispiel");
  await expect(page.getByTestId("signed-in-as")).toContainText("Freigabe");
  // Nicht verfügbare Module sind sichtbar, aber nicht als nutzbar dargestellt.
  await expect(page.getByText("Social Media Studio")).toHaveAttribute("aria-disabled", "true");
});

test("Unbekannte Personen kommen nicht hinein", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/anmelden/);
});

test("Inhalt mit KI erstellen, fehlende Angaben ergänzen, einreichen und freigeben", async ({ page }) => {
  const title = unique("Winterkonzert");
  await login(page, "anna");
  await page.goto("/inhalte/neu");
  await page.getByLabel("Titel", { exact: true }).fill(title);
  await page.getByRole("button", { name: "Anlegen" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  await page.getByLabel("Text aus Stichworten").fill("Winterkonzert, Bläserquintett, Apéro");
  await page.getByRole("button", { name: "Text erstellen" }).click();
  const suggestion = page.getByTestId("ai-suggestion");
  await expect(suggestion).toContainText("[[FEHLT: Datum und Ort]]");
  await suggestion.getByRole("button", { name: "Übernehmen" }).click();

  await expect(page.getByText("Fehlende Angaben:")).toBeVisible();
  await expect(page.getByRole("button", { name: "Zur Freigabe senden" })).toBeDisabled();

  const body = page.getByLabel("Text", { exact: true });
  const text = await body.inputValue();
  await body.fill(text.replace("[[FEHLT: Datum und Ort]]", "Freitag, 15. Januar 2027, Aarbergerhus Ligerz"));
  await page.getByRole("button", { name: "Zur Freigabe senden" }).click();
  await expect(page.getByText("In Prüfung")).toBeVisible();

  // Freigabe durch Beat (Publisher)
  const url = page.url();
  await login(page, "beat");
  await page.goto(url);
  await page.getByRole("button", { name: "Freigeben" }).click();
  await expect(page.getByText("Freigegeben", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Version 1", { exact: true })).toBeVisible();
});

test("Veranstaltung erfassen und Kommunikationspaket erstellen", async ({ page }) => {
  const title = unique("Klavierrezital");
  await login(page, "anna");
  await page.goto("/veranstaltungen/neu");
  await page.getByLabel("Titel", { exact: true }).fill(title);
  await page.getByLabel("Beginn (Datum und Zeit)").fill("2027-03-05T19:30");
  await page.getByRole("button", { name: "Speichern und weiter" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("Fr., 05.03.2027, 19:30")).toBeVisible();

  await page.getByRole("button", { name: "Kommunikationspaket erstellen" }).click();
  const pkg = page.getByTestId("event-package");
  await expect(pkg).toContainText("Fehlende Angaben: Eintrittspreis");
  await expect(page.getByLabel("Text WhatsApp")).toHaveValue(new RegExp(`\\*${title}\\*`));
  await expect(pkg.getByRole("link", { name: "In WhatsApp teilen" })).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=/);
});

test("Nicht existierende Ortszeit wird verständlich abgewiesen", async ({ page }) => {
  await login(page, "anna");
  await page.goto("/veranstaltungen/neu");
  await page.getByLabel("Titel", { exact: true }).fill(unique("Nachtkonzert"));
  await page.getByLabel("Beginn (Datum und Zeit)").fill("2027-03-28T02:30");
  await page.getByRole("button", { name: "Speichern und weiter" }).click();
  await expect(page.getByRole("alert").first()).toContainText("Sommerzeit");
});

test("Leserin bzw. Leser kann nichts anlegen", async ({ page }) => {
  await login(page, "daniel");
  await page.goto("/inhalte");
  await expect(page.getByRole("link", { name: "+ Neuer Inhalt" })).toHaveCount(0);
});

test("Organisationen sind getrennt", async ({ page }) => {
  await login(page, "eva");
  await page.goto("/inhalte");
  await expect(page.getByText("Generalversammlung des Musterverein (Test)")).toBeVisible();
  await expect(page.getByText("Tagungen und Seminare")).toHaveCount(0);
});

test("Bild hochladen und Alt-Text ergänzen", async ({ page }) => {
  await login(page, "anna");
  await page.goto("/medien");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  const name = `${unique("haus").replace(" ", "-")}.png`;
  await page.locator("#files").setInputFiles({ name, mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "Hochladen" }).click();
  await expect(page.getByText(/Datei\(en\) hochgeladen/)).toBeVisible();
  await page.getByRole("link", { name }).first().click();
  await page.getByLabel("Alt-Text (Bildbeschreibung)").fill("Das Aarbergerhus am Bielersee");
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByText("Gespeichert.")).toBeVisible();
});

test("Administratorin sieht das Protokoll", async ({ page }) => {
  await login(page, "claudia");
  await page.goto("/einstellungen/protokoll");
  await expect(page.getByText("session.login").first()).toBeVisible();
});
