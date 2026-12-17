"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import { Account } from "@/components/account";

function LoginContent() {
  const router = useRouter();
  const search = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 12) {
      setError("Password must contain at least 12 characters.");
      return;
    }
    const form = new URLSearchParams({ username: email, password });
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000"}/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
    }).then(async (response) => {
      const body = await response.json();
      if (!response.ok) {
        setError(body.detail ?? "Invalid email or password.");
        return;
      }
      localStorage.setItem("dopplr_token", body.access_token);
      const next = search.get("next");
      const destination = next && next.startsWith("/") && !next.startsWith("//") ? next : "/workspace";
      router.push(destination);
    }).catch(() => setError("The authentication service is unavailable."));
  }

  return (
    <Account>
      <form onSubmit={submit} noValidate>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
        <button className="button button-primary" type="submit">Continue</button>
        {error && <p role="alert">{error}</p>}
      </form>
    </Account>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="shell"><main className="container page"><p role="status">Loading sign in...</p></main></div>}>
      <LoginContent />
    </Suspense>
  );
}
