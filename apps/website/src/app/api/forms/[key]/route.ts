import { looksLikeSpam, mailConfigured, sendFormMail } from "@/lib/forms";
import { currentSite } from "@/lib/site";

const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 5;
}

export async function POST(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const form = await req.formData();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unbekannt";
  const site = await currentSite();
  const email = site?.site.contact.email ?? "";
  if (looksLikeSpam(form) || rateLimited(ip)) return Response.redirect(new URL("/danke/?status=gesendet", req.url), 303);
  if (!mailConfigured()) return Response.redirect(new URL(`/danke/?status=manuell&email=${encodeURIComponent(email)}`, req.url), 303);
  let labels: string[];
  try {
    labels = JSON.parse(String(form.get("_labels") ?? "[]"));
  } catch {
    labels = [];
  }
  const lines: [string, string][] = labels.map((l, i) => [l.slice(0, 200), String(form.get(`f${i}`) ?? "").slice(0, 5000)]);
  try {
    await sendFormMail(`Website-Formular «${key}»`, lines);
  } catch {
    return Response.redirect(new URL(`/danke/?status=fehler&email=${encodeURIComponent(email)}`, req.url), 303);
  }
  return Response.redirect(new URL("/danke/?status=gesendet", req.url), 303);
}
