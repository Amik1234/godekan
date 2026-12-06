import Link from "next/link";
import { AuthorCabinet } from "@/components/AuthorCabinet";
import { getCabinetData } from "@/lib/cabinet/queries";

export const dynamic = "force-dynamic";

export default async function CabinetPage() {
  const { user, works, pendingWorks, originalOptions, unavailable } =
    await getCabinetData();

  return (
    <main className="godekan-container" style={{ paddingBlock: "2rem" }}>
      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <p className="godekan-kicker">Личное пространство</p>
        <h1 className="godekan-h1">Кабинет участника годекана</h1>
        {user && (
          <p className="godekan-subtitle">
            {user.name} · Ранг: {user.rankTitle}
          </p>
        )}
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
        <AuthorCabinet
          user={user}
          initialWorks={works}
          initialPendingWorks={pendingWorks}
          originalOptions={originalOptions}
        />
      )}
    </main>
  );
}
