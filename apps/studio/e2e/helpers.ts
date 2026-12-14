import { expect, type Page } from "@playwright/test";

export const PEOPLE = {
  anna: "anna.muster@aarbergerhus.example",
  beat: "beat.beispiel@aarbergerhus.example",
  claudia: "claudia.test@aarbergerhus.example",
  daniel: "daniel.leser@aarbergerhus.example",
  eva: "eva.verein@musterverein.example",
} as const;

export async function login(page: Page, who: keyof typeof PEOPLE) {
  await page.context().clearCookies();
  await page.goto("/anmelden");
  await page.getByLabel("E-Mail-Adresse").selectOption(PEOPLE[who]);
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page.getByRole("heading", { name: "Was möchten Sie heute tun?" })).toBeVisible();
}

export const unique = (prefix: string) => `${prefix} ${Date.now().toString(36)}`;
