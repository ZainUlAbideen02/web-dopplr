"use client";

import { useState } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export default function LoginPage() {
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
      setError("Sign-in password validation requires at least 12 characters.");
      return;
    }
    setError("Authentication will be connected in Phase 2.");
  }

  return (
    <div className="shell">
      <Navbar />
      <main className="container page">
        <div className="eyebrow">Account access</div>
        <h1>Sign in</h1>
        <form onSubmit={submit} className="phase-panel" noValidate>
          <label htmlFor="email">Email</label>
          <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)}
            style={{ display:"block", width:"100%", margin:"8px 0 18px", padding:"12px", borderRadius:"8px", border:"1px solid var(--line)", background:"#0b111c", color:"#eef6fb" }} />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)}
            style={{ display:"block", width:"100%", margin:"8px 0 18px", padding:"12px", borderRadius:"8px", border:"1px solid var(--line)", background:"#0b111c", color:"#eef6fb" }} />
          <button className="button button-primary" type="submit">Continue</button>
          {error && <p role="alert" className="page-copy" style={{ marginTop:"16px" }}>{error}</p>}
        </form>
      </main>
      <Footer />
    </div>
  );
}
