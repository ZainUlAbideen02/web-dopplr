"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { api } from "@/lib/api";

export default function ProfilePage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!localStorage.getItem("dopplr_token")) {
      router.replace("/login?next=/profile");
      return;
    }
    void api<{ email:string; role:string; display_name:string }>("/users/me").then((result) => {
      if (result.ok) {
        setEmail(result.data.email);
        setRole(result.data.role);
        setDisplayName(result.data.display_name ?? "");
      } else setMessage(result.detail);
      setLoading(false);
    });
  }, [router]);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (loading || !email) return;
    if (displayName.trim().length < 1 || displayName.trim().length > 80) {
      setMessage("Display name must contain 1 to 80 characters.");
      return;
    }
    const result = await api("/users/me", {
      method:"PUT",
      body: JSON.stringify({ display_name: displayName.trim() }),
    });
    setMessage(result.ok ? "Display name updated." : result.detail);
  }
  return (
    <div className="shell">
      <Navbar />
      <main className="container page">
        <div className="eyebrow">Profile</div>
        <h1>Account</h1>
        <form className="phase-panel" onSubmit={save}>
          <label>Email</label>
          <input value={email} readOnly />
          <label>Role</label>
          <input value={role} readOnly />
          <label htmlFor="display-name">Display name</label>
          <input id="display-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={80} disabled={loading || !email} />
          <button className="button button-primary" type="submit" disabled={loading || !email}>Save profile</button>
          {loading && <p role="status">Loading profile…</p>}
          {message && <p role="alert" className="page-copy">{message}</p>}
        </form>
      </main>
      <Footer />
    </div>
  );
}
