/**
 * Anmeldung über Auth.js. Zugelassen werden nur eingeladene, aktive Personen
 * mit einer aktiven Mitgliedschaft. Microsoft Entra ID, sobald konfiguriert
 * (Entscheid D3); lokal die Entwicklungsanmeldung mit Seed-Personen.
 */
import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import { appDb, userForLogin } from "@solutioncontent/database";
import { checkLogin } from "@solutioncontent/core";
import { currentIp, ipFromHeaders } from "@/lib/request";
import { devLoginEnabled, entraConfigured } from "@/lib/config";

declare module "next-auth" {
  interface Session {
    userId: string;
  }
}

const ENTRA = "microsoft-entra-id";
const providers: NextAuthConfig["providers"] = [];

if (entraConfigured()) {
  providers.push(
    MicrosoftEntraID({
      clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
      clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
      issuer: process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER,
    }),
  );
}

if (devLoginEnabled()) {
  providers.push(
    Credentials({
      id: "development",
      name: "Entwicklungsanmeldung",
      credentials: { email: { label: "E-Mail-Adresse", type: "email" } },
      async authorize(input, request) {
        const email = typeof input?.email === "string" ? input.email.trim() : "";
        const r = await checkLogin(appDb(), { email, entraOid: null, ip: ipFromHeaders(request.headers) });
        return r.ok ? { id: r.userId, name: r.name, email } : null;
      },
    }),
  );
}

function entraOid(profile: unknown): string | null {
  const oid = (profile as { oid?: unknown } | undefined)?.oid;
  return typeof oid === "string" ? oid : null;
}

function emailFromProfile(profile: unknown, fallback?: string | null): string | null {
  const p = profile as { email?: unknown; preferred_username?: unknown } | undefined;
  if (typeof p?.email === "string") return p.email;
  if (typeof p?.preferred_username === "string") return p.preferred_username;
  return fallback ?? null;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/anmelden", error: "/anmelden" },
  trustHost: process.env.AUTH_TRUST_HOST === "true",
  callbacks: {
    async signIn({ account, profile, user }) {
      if (account?.provider !== ENTRA) return true;
      const r = await checkLogin(appDb(), { email: emailFromProfile(profile, user.email), entraOid: entraOid(profile), ip: await currentIp() });
      return r.ok ? true : `/anmelden?fehler=${r.reason}`;
    },
    async jwt({ token, user, account, profile }) {
      if (account && user) {
        if (account.provider === ENTRA) {
          const person = await userForLogin(appDb(), emailFromProfile(profile, user.email) ?? "", entraOid(profile));
          if (!person) throw new Error("Person nicht gefunden.");
          token.userId = person.id;
        } else {
          token.userId = user.id;
        }
      }
      return token;
    },
    async session({ session, token }) {
      session.userId = typeof token.userId === "string" ? token.userId : "";
      return session;
    },
  },
});
