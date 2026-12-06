export default function PrivacyPage() {
  return (
    <main className="godekan-container" style={{ paddingBlock: "2rem" }}>
      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <p className="godekan-kicker">Правовая информация</p>
        <h1 className="godekan-h1">Политика обработки персональных данных</h1>
        <p className="godekan-subtitle">
          В соответствии с Федеральным законом № 152-ФЗ «О персональных данных».
        </p>
      </header>

      <div className="godekan-card" style={{ display: "grid", gap: "1rem" }}>
        <section>
          <h2 style={{ marginBottom: "0.5rem" }}>1. Какие данные собираются</h2>
          <p style={{ margin: 0 }}>
            При регистрации на сайте «Бумажный годекан» сохраняются имя или псевдоним,
            адрес электронной почты, а также добровольно указанные сведения о родном ауле
            и биографии.
          </p>
        </section>

        <section>
          <h2 style={{ marginBottom: "0.5rem" }}>2. Цели обработки и защита</h2>
          <p style={{ margin: 0 }}>
            Электронная почта используется только для входа в аккаунт и не публикуется в
            открытом доступе. Пароли хранятся в зашифрованном виде. Данные не передаются
            третьим лицам, за исключением случаев, предусмотренных законодательством РФ.
          </p>
        </section>

        <section>
          <h2 style={{ marginBottom: "0.5rem" }}>3. Права пользователя</h2>
          <p style={{ margin: 0 }}>
            Вы можете в любой момент изменить свои данные в личном кабинете или запросить
            удаление аккаунта у администрации клуба.
          </p>
        </section>
      </div>
    </main>
  );
}
