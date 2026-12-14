const TEXT: Record<string, string> = {
  gesendet: "Vielen Dank! Ihre Nachricht ist bei uns eingegangen.",
  manuell: "Das Formular ist zurzeit nicht verfügbar. Bitte schreiben Sie uns direkt eine E-Mail.",
  fehler: "Ihre Nachricht konnte nicht gesendet werden. Bitte schreiben Sie uns direkt eine E-Mail.",
  newsletter: "Die Newsletter-Anmeldung wird gerade umgestellt. Bitte melden Sie sich per E-Mail an.",
};

export default async function Danke({ searchParams }: { searchParams: Promise<{ status?: string; email?: string }> }) {
  const p = await searchParams;
  const email = /^[^\s@<>"]+@[^\s@<>"]+$/.test(p.email ?? "") ? p.email : null;
  return (
    <div className="ah-site">
      <section className="ah-section ah-bg-grey" style={{ minHeight: "60vh" }}>
        <div className="ah-inner">
          <h1 className="ah-h2">{p.status === "gesendet" ? "Danke" : "Hinweis"}</h1>
          <p>{TEXT[p.status ?? ""] ?? TEXT.gesendet}</p>
          {p.status !== "gesendet" && email && (
            <p>
              <a href={`mailto:${email}`}>{email}</a>
            </p>
          )}
          <p>
            <a href="/start/">Zur Startseite</a>
          </p>
        </div>
      </section>
    </div>
  );
}
