import Link from "next/link";
import { listNominations } from "@/lib/nominations/queries";

export const dynamic = "force-dynamic";

export default async function NominationsPage() {
  const { years, unavailable } = await listNominations();

  return (
    <main className="godekan-container" style={{ paddingBlock: "2rem" }}>
      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div className="godekan-vignette" style={{ width: "72px", height: "72px" }}>
            <img
              src="/images/contests-laurel.jpg"
              alt="Виньетка ежегодных номинаций"
            />
          </div>
          <div>
            <p className="godekan-kicker">Премии и признание клуба</p>
            <h1 className="godekan-h1">Ежегодные номинации</h1>
            <p className="godekan-subtitle">
              Итоги литературного года «Бумажного годекана»: лауреаты и номинанты
              в прозе, поэзии и переводах.
            </p>
            <p style={{ marginTop: "0.75rem", marginBottom: 0 }}>
              <Link href="/honor-board" className="godekan-link">
                Перейти на Доску почета
              </Link>
            </p>
          </div>
        </div>
      </header>

      {unavailable ? (
        <div className="godekan-card">
          <p className="godekan-muted">
            База данных временно недоступна. Попробуйте обновить страницу позже.
          </p>
        </div>
      ) : years.length === 0 ? (
        <div className="godekan-card">
          <p className="godekan-muted">Номинации пока не объявлены.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "2rem" }}>
          {years.map((group) => (
            <section key={group.year}>
              <h2 style={{ marginBottom: "1rem" }}>{group.year} год</h2>
              <div className="godekan-grid">
                {group.nominations.map((nom) => (
                  <article key={nom.id} className="godekan-card">
                    <p className="godekan-kicker">
                      {nom.status === "closed" ? "Итоги подведены" : "Идёт отбор"}
                    </p>
                    <h3 style={{ marginTop: "0.25rem", marginBottom: "0.5rem" }}>
                      {nom.title}
                    </h3>
                    {nom.description && (
                      <p className="godekan-muted" style={{ marginBottom: "0.75rem" }}>
                        {nom.description}
                      </p>
                    )}
                    {nom.nominees.length === 0 ? (
                      <p className="godekan-muted">Номинанты пока не добавлены.</p>
                    ) : (
                      <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.5rem" }}>
                        {nom.nominees.map((m) => (
                          <li key={m.id}>
                            <strong>{m.isWinner ? "Лауреат: " : "Номинант: "}</strong>
                            {m.authorSlug ? (
                              <Link href={`/people/${m.authorSlug}`} className="godekan-link">
                                {m.authorName}
                              </Link>
                            ) : (
                              m.authorName
                            )}
                            {m.workTitle && m.workSlug && (
                              <>
                                {" "}
                                (<Link href={`/works/${m.workSlug}`} className="godekan-link">{m.workTitle}</Link>)
                              </>
                            )}
                            {m.citation && (
                              <span className="godekan-muted"> – {m.citation}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
