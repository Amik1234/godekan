import Link from "next/link";
import { AuthorCabinet } from "@/components/AuthorCabinet";
import { getCabinetData } from "@/lib/cabinet/queries";

export const dynamic = "force-dynamic";

export default async function CabinetPage() {
  const { user, works, posts, pendingWorks, originalOptions, notifications, unavailable } =
    await getCabinetData();

  return (
    <main className="godekan-container" style={{ paddingBlock: "2rem" }}>
      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div className="godekan-vignette" style={{ width: "72px", height: "72px" }}>
            <img
              src="/images/posts-hearth.jpg"
              alt="Кабинет участника годекана"
            />
          </div>
          <div>
            <p className="godekan-kicker">Личное пространство</p>
            <h1 className="godekan-h1">Кабинет участника годекана</h1>
            {user && (
              <p className="godekan-subtitle">
                {user.name} · Ранг: {user.rankTitle}
              </p>
            )}
          </div>
        </div>
      </header>

      {unavailable ? (
        <div className="godekan-card">
          <p className="godekan-muted">
            База данных временно недоступна. Попробуйте обновить страницу позже.
          </p>
        </div>
      ) : !user ? (
        <div className="godekan-card">
          <p style={{ marginBottom: "1rem" }}>
            Войдите в аккаунт, чтобы управлять черновиками, публиковать произведения и редактировать профиль.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link href="/login" className="godekan-btn godekan-btn-primary">
              Войти
            </Link>
            <Link href="/register" className="godekan-btn">
              Регистрация
            </Link>
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "1.5rem" }}>
          {notifications.length > 0 && (
            <section className="godekan-card" aria-label="Уведомления">
              <h2 style={{ margin: "0 0 0.65rem", fontSize: "1.15rem" }}>
                События и уведомления ({notifications.length})
              </h2>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.45rem" }}>
                {notifications.map((n) => (
                  <li key={n.id}>
                    <Link href={n.href} className="godekan-link">
                      {n.text}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <AuthorCabinet
            user={user}
            initialWorks={works}
            initialPosts={posts}
            initialPendingWorks={pendingWorks}
            originalOptions={originalOptions}
          />
        </div>
      )}
    </main>
  );
}
