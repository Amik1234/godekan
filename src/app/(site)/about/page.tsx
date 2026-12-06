import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="godekan-container" style={{ paddingBlock: "2rem" }}>
      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div className="godekan-vignette" style={{ width: "72px", height: "72px" }}>
            <img
              src="/images/hero-godekan.jpg"
              alt="Горский годекан"
            />
          </div>
          <div>
            <p className="godekan-kicker">О проекте</p>
            <h1 className="godekan-h1">О клубе «Бумажный годекан»</h1>
            <p className="godekan-subtitle">
              Литературное пространство для авторов и читателей Дагестана и Кавказа.
            </p>
          </div>
        </div>
      </header>

      <div className="godekan-card" style={{ display: "grid", gap: "1rem" }}>
        <section>
          <h2 style={{ marginBottom: "0.5rem" }}>Традиция и миссия</h2>
          <p style={{ margin: 0 }}>
            Годекан – это место живого слова, уважительного диалога и честного состязания.
            «Бумажный годекан» объединяет прозу, поэзию, переводы и критику на русском и
            национальных языках Дагестана.
          </p>
        </section>

        <section>
          <h2 style={{ marginBottom: "0.5rem" }}>Основные правила сообщества</h2>
          <ul style={{ margin: 0, paddingLeft: "1.25rem", display: "grid", gap: "0.35rem" }}>
            <li>Уважительное отношение к авторам, языкам и культурам народов Дагестана.</li>
            <li>Запрещены оскорбления, разжигание розни, плагиат и спам.</li>
            <li>В слепых конкурсах авторы соблюдают анонимность до подведения итогов.</li>
            <li>Публикуя текст, автор подтверждает своё авторство или право на перевод.</li>
          </ul>
        </section>

        <p style={{ margin: 0 }}>
          <Link href="/poster" className="godekan-link">
            Перейти к памятке авторам и правилам оформления глав →
          </Link>
        </p>
      </div>
    </main>
  );
}
