"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export default function HistoryPage() {
  const router = useRouter();
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    const token = localStorage.getItem("dopplr_token");
    if (!token) {
      router.replace("/login");
      return;
    }
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000"}/history`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then(async (response) => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.detail ?? "History unavailable.");
      setItems(body.items);
    }).catch((reason: Error) => setError(reason.message));
  }, [router]);
  return (
    <div className="shell">
      <Navbar />
      <main className="container page">
        <div className="eyebrow">Prediction history</div>
        <h1>Your analyses</h1>
        {error && <p role="alert" style={{ color:"#ffaaa5" }}>{error}</p>}
        {!error && items.length === 0 && <p role="status">No predictions yet.</p>}
        {items.map((item) => <article className="phase-panel" key={String(item.id)}>
          <strong>Gesture {String(item.class_id)}</strong>
          <p>{Number(item.confidence).toFixed(4)} confidence · {String(item.model_version)}</p>
        </article>)}
      </main>
      <Footer />
    </div>
  );
}
