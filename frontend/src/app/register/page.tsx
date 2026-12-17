"use client";

import { useState } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000"}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const body = await response.json();
      if (!response.ok) {
        setMessage(body.detail ?? "Registration failed.");
        return;
      }
      setMessage("Account created. You can now sign in.");
    } catch {
      setMessage("The registration service is unavailable.");
    }
  }
  return (
    <div className="shell">
      <Navbar />
      <main className="container page">
        <div className="eyebrow">Account access</div>
        <h1>Create account</h1>
        <form className="phase-panel" onSubmit={submit}>
          <label htmlFor="register-email">Email</label>
          <input id="register-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label htmlFor="register-password">Password</label>
          <input id="register-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={12} required />
          <button className="button button-primary" type="submit">Create account</button>
          {message && <p role="alert" className="page-copy">{message}</p>}
        </form>
      </main>
      <Footer />
    </div>
  );
}
