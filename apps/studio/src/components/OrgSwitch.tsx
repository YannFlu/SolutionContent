import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ORG_COOKIE } from "@/lib/session";

/** Wechsel der aktiven Organisation (nur bei mehreren Mitgliedschaften sichtbar). */
export function OrgSwitch({ current, options }: { current: string; options: { id: string; name: string }[] }) {
  const name = options.find((o) => o.id === current)?.name ?? "";
  if (options.length < 2) return <span className="text-sm text-on-navy-muted">{name}</span>;
  async function change(form: FormData) {
    "use server";
    const id = String(form.get("org") ?? "");
    (await cookies()).set(ORG_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
    redirect("/");
  }
  return (
    <form action={change} className="flex items-center gap-2">
      <label htmlFor="org" className="sr-only">
        Organisation
      </label>
      <select id="org" name="org" defaultValue={current} className="rounded-sm bg-white px-2 py-1 text-sm text-ink">
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
      <button className="text-sm text-on-navy-muted underline">wechseln</button>
    </form>
  );
}
