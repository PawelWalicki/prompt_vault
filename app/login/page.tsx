"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

async function getErrorMessage(response: Response, fallback: string) {
  const result: unknown = await response.json();

  if (
    typeof result === "object" &&
    result !== null &&
    "error" in result &&
    typeof result.error === "string"
  ) {
    return result.error;
  }

  return fallback;
}

export default function LoginPage() {
  const router = useRouter();
  const [busy, setBusy] = useState<"login" | "logout" | null>(null);
  const [message, setMessage] = useState("");

  async function logIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("login");
    setMessage("");

    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          login: formData.get("login"),
          password: formData.get("password"),
        }),
      });

      if (!response.ok) {
        setMessage(await getErrorMessage(response, "Nie udało się zalogować."));
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setMessage("Nie udało się połączyć z serwerem. Spróbuj ponownie.");
    } finally {
      setBusy(null);
    }
  }

  async function logOut() {
    setBusy("logout");
    setMessage("");

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });

      if (!response.ok) {
        setMessage(await getErrorMessage(response, "Nie udało się wylogować."));
        return;
      }

      setMessage("Wylogowano.");
    } catch {
      setMessage("Nie udało się połączyć z serwerem. Spróbuj ponownie.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand">
          <span className="brand-mark" aria-hidden="true">P</span>
          <span>Prompt Vault</span>
        </div>

        <p className="login-eyebrow">WITAJ PONOWNIE</p>
        <h1 id="login-title">Zaloguj się</h1>
        <p className="login-description">Wpisz dane logowania, aby przejść do swojej biblioteki.</p>

        <form className="login-form" onSubmit={logIn}>
          <label htmlFor="login">Login</label>
          <input
            id="login"
            name="login"
            type="text"
            autoComplete="username"
            placeholder="Wpisz login"
            required
          />

          <label htmlFor="password">Hasło</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Wpisz hasło"
            required
          />

          {message && <p className="login-message" role="status">{message}</p>}

          <button className="login-submit" type="submit" disabled={busy !== null}>
            {busy === "login" ? "Logowanie..." : "Zaloguj się"}
          </button>
        </form>

        <div className="login-logout">
          <span>Masz już otwartą sesję?</span>
          <button type="button" onClick={logOut} disabled={busy !== null}>
            {busy === "logout" ? "Wylogowywanie..." : "Wyloguj"}
          </button>
        </div>
      </section>
    </main>
  );
}