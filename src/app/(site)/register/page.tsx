"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { slugifyTitle } from "@/lib/validation/workRules";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [aulOrigin, setAulOrigin] = useState("");
  const [role, setRole] = useState<"reader" | "author">("author");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName || !trimmedEmail || !password) {
      setError("Заполните имя, электронную почту и пароль.");
      return;
    }

    const baseSlug = slugifyTitle(trimmedName) || "user";
    const uniqueSuffix = Date.now().toString(36).slice(-4);
    const slug = `${baseSlug}-${uniqueSuffix}`;

    setPending(true);
    try {
      const registerResponse = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          password,
          slug,
          role,
          ...(aulOrigin.trim() ? { aulOrigin: aulOrigin.trim() } : {}),
        }),
      });

      const registerData = (await registerResponse.json().catch(() => ({}))) as {
        errors?: Array<{ message?: string }>;
        message?: string;
      };

      if (!registerResponse.ok) {
        const message =
          registerData.errors?.[0]?.message ??
          registerData.message ??
          "Не удалось создать аккаунт. Проверьте данные и попробуйте снова.";
        setError(message);
        return;
      }

      const loginResponse = await fetch("/api/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: trimmedEmail,
          password,
        }),
      });

      if (!loginResponse.ok) {
        router.push("/login");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Ошибка соединения. Попробуйте ещё раз.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main style={{ maxWidth: "460px", margin: "0 auto" }}>
      <header style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "2rem", margin: "0 0 0.5rem" }}>
          Регистрация на годекане
        </h1>
        <p className="godekan-subtitle">
          Создайте профиль читателя, чтобы участвовать в жизни сообщества.
        </p>
      </header>

      <section className="godekan-card">
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "1rem" }}>
          <div>
            <label
              htmlFor="register-name"
              style={{ display: "block", marginBottom: "0.35rem", fontSize: "0.92rem" }}
            >
              Имя или псевдоним
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например, Расул"
              style={{
                width: "100%",
                padding: "0.6rem 0.75rem",
                borderRadius: "6px",
                border: "1px solid var(--border-stone)",
                backgroundColor: "var(--bg-paper)",
                fontSize: "0.95rem",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="register-email"
              style={{ display: "block", marginBottom: "0.35rem", fontSize: "0.92rem" }}
            >
              Электронная почта
            </label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="reader@example.com"
              style={{
                width: "100%",
                padding: "0.6rem 0.75rem",
                borderRadius: "6px",
                border: "1px solid var(--border-stone)",
                backgroundColor: "var(--bg-paper)",
                fontSize: "0.95rem",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="register-password"
              style={{ display: "block", marginBottom: "0.35rem", fontSize: "0.92rem" }}
            >
              Пароль
            </label>
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: "100%",
                padding: "0.6rem 0.75rem",
                borderRadius: "6px",
                border: "1px solid var(--border-stone)",
                backgroundColor: "var(--bg-paper)",
                fontSize: "0.95rem",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="register-aul"
              style={{ display: "block", marginBottom: "0.35rem", fontSize: "0.92rem" }}
            >
              Родной аул (необязательно)
            </label>
            <input
              id="register-aul"
              type="text"
              value={aulOrigin}
              onChange={(e) => setAulOrigin(e.target.value)}
              placeholder="Например, Цада"
              style={{
                width: "100%",
                padding: "0.6rem 0.75rem",
                borderRadius: "6px",
                border: "1px solid var(--border-stone)",
                backgroundColor: "var(--bg-paper)",
                fontSize: "0.95rem",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="register-role"
              style={{ display: "block", marginBottom: "0.35rem", fontSize: "0.92rem" }}
            >
              Статус на годекане
            </label>
            <select
              id="register-role"
              value={role}
              onChange={(e) => setRole(e.target.value === "reader" ? "reader" : "author")}
              style={{
                width: "100%",
                padding: "0.6rem 0.75rem",
                borderRadius: "6px",
                border: "1px solid var(--border-stone)",
                backgroundColor: "var(--bg-paper)",
                fontSize: "0.95rem",
              }}
            >
              <option value="author">Автор (публикация текстов, участие в конкурсах и дуэлях)</option>
              <option value="reader">Читатель (чтение, комментарии, реакции и голосование)</option>
            </select>
          </div>

          {error && (
            <p style={{ margin: 0, color: "var(--accent-terracotta)", fontSize: "0.9rem" }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            style={{
              padding: "0.6rem 1.1rem",
              borderRadius: "6px",
              border: "1px solid var(--ink-primary)",
              backgroundColor: "var(--ink-primary)",
              color: "var(--bg-card)",
              cursor: pending ? "wait" : "pointer",
              fontSize: "0.95rem",
              fontWeight: 500,
            }}
          >
            {pending ? "Создание аккаунта..." : "Зарегистрироваться"}
          </button>
        </form>

        <p className="godekan-muted" style={{ margin: "1.25rem 0 0", fontSize: "0.92rem" }}>
          Уже есть аккаунт?{" "}
          <Link href="/login">Войти</Link>
        </p>
      </section>
    </main>
  );
}
