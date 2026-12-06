import Link from "next/link";
import { ROLE_LABELS } from "@/lib/access/roles";
import { listPeople } from "@/lib/people";

export const dynamic = "force-dynamic";

export default async function PeoplePage() {
  const { people, unavailable } = await listPeople();

  return (
    <main>
      <header style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "2rem", margin: "0 0 0.5rem" }}>
          Люди годекана
        </h1>
        <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
          Каталог авторов, рассказчиков и читателей сообщества «Бумажный годекан».
        </p>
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
