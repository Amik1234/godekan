"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Введите электронную почту и пароль.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        errors?: Array<{ message?: string }>;
        message?: string;
      };

      if (!response.ok) {
        const message =
          data.errors?.[0]?.message ??
          data.message ??
          "Неверная электронная почта или пароль.";
        setError(message);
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
          Вход на годекан
        </h1>
        <p style={{ margin: 0, color: "#5c5146" }}>
          Войдите, чтобы оставлять реакции и участвовать в обсуждениях.
        </p>
      </header>

      <section className="godekan-card">
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "1rem" }}>
          <div>
            <label
              htmlFor="login-email"
              style={{ display: "block", marginBottom: "0.35rem", fontSize: "0.92rem" }}
            >
              Электронная почта
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="author@example.com"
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
              htmlFor="login-password"
              style={{ display: "block", marginBottom: "0.35rem", fontSize: "0.92rem" }}
            >
              Пароль
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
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

          {error && (
            <p style={{ margin: 0, color: "#8b261d", fontSize: "0.9rem" }}>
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
            {pending ? "Вход..." : "Войти"}
          </button>
        </form>

        <p style={{ margin: "1.25rem 0 0", fontSize: "0.92rem", color: "#5c5146" }}>
          Нет аккаунта?{" "}
          <Link href="/register">Зарегистрироваться</Link>
        </p>
      </section>
    </main>
  );
}
