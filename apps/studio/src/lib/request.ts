import { headers } from "next/headers";

export function ipFromHeaders(h: Headers | Record<string, string | string[] | undefined> | undefined): string | null {
  const get = (k: string) => (h instanceof Headers ? h.get(k) : (h?.[k] as string | undefined));
  const v = get("x-forwarded-for") ?? get("x-real-ip");
  const ip = typeof v === "string" ? v.split(",")[0]?.trim() : null;
  return ip && /^[0-9a-f.:]+$/i.test(ip) ? ip : null;
}

export async function currentIp(): Promise<string | null> {
  return ipFromHeaders(await headers());
}
