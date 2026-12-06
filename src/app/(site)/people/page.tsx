import Link from "next/link";
import { ROLE_LABELS } from "@/lib/access/roles";
import { listPeople } from "@/lib/people";

export const dynamic = "force-dynamic";

export default async function PeoplePage() {
  const { people, unavailable } = await listPeople();

  return (
    <main>
      <header className="godekan-hero" style={{ marginBottom: "1.75rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div className="godekan-vignette" style={{ width: "72px", height: "72px" }}>
            <img
              src="/images/hall-eagles.jpg"
              alt="Сообщество авторов годекана"
            />
          </div>
          <div>
            <p className="godekan-kicker">Сообщество клуба</p>
            <h1 className="godekan-h1" style={{ marginBottom: "0.35rem" }}>
              Люди годекана
            </h1>
            <p className="godekan-subtitle">
              Каталог авторов, рассказчиков и читателей сообщества «Бумажный годекан».
            </p>
          </div>
        </div>
      </header>

      {unavailable ? (
        <section
          style={{
            padding: "1.25rem",
            border: "1px solid var(--border-stone)",
            borderRadius: "8px",
            backgroundColor: "var(--bg-card)",
          }}
        >
          <p style={{ margin: 0 }}>
            Каталог участников временно недоступен: не удалось подключиться к базе данных.
          </p>
        </section>
      ) : people.length === 0 ? (
        <section
          style={{
            padding: "1.25rem",
            border: "1px solid var(--border-stone)",
            borderRadius: "8px",
            backgroundColor: "var(--bg-card)",
          }}
        >
          <p style={{ margin: 0 }}>
            Пока в каталоге нет ни одного участника.
          </p>
        </section>
      ) : (
        <ul
          style={{
            listStyle: "none",
            padding: 0,
            margin: 0,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: "1rem",
          }}
        >
          {people.map((person) => (
            <li
              key={person.id}
              style={{
                padding: "1.25rem",
                border: "1px solid var(--border-stone)",
                borderRadius: "8px",
                backgroundColor: "var(--bg-card)",
              }}
            >
              <div style={{ marginBottom: "0.5rem" }}>
                <Link
                  href={`/people/${person.slug}`}
                  style={{
                    color: "var(--ink-primary)",
                    fontSize: "1.15rem",
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                >
                  {person.name}
                </Link>
              </div>
              <div
                style={{
                  fontSize: "0.9rem",
                  color: "var(--ink-muted)",
                  marginBottom: "0.5rem",
                }}
              >
                <span>{person.rankTitle}</span>
                {" · "}
                <span>{ROLE_LABELS[person.role] ?? person.role}</span>
              </div>
              {person.aulOrigin && (
                <div
                  style={{
                    fontSize: "0.9rem",
                    color: "var(--ink-secondary)",
                    marginBottom: "0.5rem",
                  }}
                >
                  Аул: {person.aulOrigin}
                </div>
              )}
              {person.bio && (
                <p
                  style={{
                    margin: "0.5rem 0 0",
                    fontSize: "0.95rem",
                    color: "#3d342c",
                  }}
                >
                  {person.bio}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
