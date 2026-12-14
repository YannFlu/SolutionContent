import { expect, test } from "@playwright/test";
import { login, unique } from "./helpers";

test("Seite anlegen, Block bearbeiten, freigeben und veröffentlichen", async ({ page }) => {
  const slug = unique("e2e").replace(" ", "-").toLowerCase();
  const title = `Sommerkonzerte ${slug}`;
  await login(page, "anna");
  await page.goto("/website");
  await page.getByLabel("Titel", { exact: true }).fill(title);
  await page.getByLabel("Adresse").fill(`/${slug}/`);
  await page.getByRole("button", { name: "Seite anlegen" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  // Block hinzufügen; Design-Felder gibt es nicht, nur Inhalt und erlaubte Varianten
  await page.getByLabel("Block hinzufügen (erlaubt in dieser Vorlage)").selectOption({ label: "Text" });
  await page.getByRole("button", { name: "Hinzufügen" }).click();
  await page.getByLabel("Titel", { exact: true }).last().fill("Kultur am See");
  await page.getByLabel("Text", { exact: true }).fill("Konzerte im **Aarbergerhus**.");
  await page.getByRole("button", { name: "Entwurf speichern" }).click();
  await expect(page.getByText("Entwurf gespeichert.")).toBeVisible();

  // Vorschau im Design der Website
  const preview = await page.context().newPage();
  await preview.goto(page.url().replace("/website/", "/vorschau/"));
  await expect(preview.getByText("Vorschau – nicht veröffentlicht")).toBeVisible();
  await expect(preview.locator(".ah-section strong")).toHaveText("Aarbergerhus");
  await preview.close();

  await page.getByRole("button", { name: "Zur Freigabe senden" }).click();
  await expect(page.getByText("Zur Freigabe gesendet.")).toBeVisible();

  const url = page.url();
  await login(page, "beat");
  await page.goto(url);
  await page.getByRole("button", { name: "Freigeben", exact: true }).click();
  await expect(page.getByText(/Freigegeben\. Veröffentlicht wird/)).toBeVisible();

  await page.goto("/website");
  await page.getByRole("button", { name: "Website veröffentlichen" }).click();
  await expect(page.getByText(/Veröffentlichung gestartet/)).toBeVisible();
  // Der Worker im Studio arbeitet den Auftrag ab
  await expect(async () => {
    await page.reload();
    await expect(page.getByText("erledigt").first()).toBeVisible();
  }).toPass({ timeout: 20_000 });
  await expect(page.getByText(/live/).first()).toBeVisible();
});

test("Redaktion kann nicht veröffentlichen", async ({ page }) => {
  await login(page, "anna");
  await page.goto("/website");
  await expect(page.getByRole("button", { name: "Website veröffentlichen" })).toHaveCount(0);
});
