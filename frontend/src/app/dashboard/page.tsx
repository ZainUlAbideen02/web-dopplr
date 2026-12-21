"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { api } from "@/lib/api";
import { classLabel } from "@/lib/class-patterns";

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  type Prediction = { id:string; class_id:number; confidence:number; model_version:string };
  const [history, setHistory] = useState<Prediction[]>([]);
  const [predictionCount, setPredictionCount] = useState(0);
  const [analysisCount, setAnalysisCount] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem("dopplr_token");
    if (!token) {
      router.replace("/login?next=/dashboard");
      return;
    }
    void Promise.all([
      api<{ items:Prediction[]; total:number }>("/history?page=1&page_size=5"),
      api<{ items:Array<{id:string}>; total:number }>("/analyses?page=1&page_size=5"),
    ]).then(([historyResult, analysesResult]) => {
      if (!historyResult.ok) {
        setError(historyResult.detail);
      } else {
        setHistory(historyResult.data.items);
        setPredictionCount(historyResult.data.total);
      }
      if (analysesResult.ok) {
        setAnalysisCount(analysesResult.data.total);
      }
      setLoading(false);
    });
  }, [router]);

  return (
    <div className="shell">
      <Navbar />
      <main className="container page">
        <div className="eyebrow">Dashboard</div>
        <h1>Your activity</h1>
        {loading && <p role="status">Loading dashboard...</p>}
        {error && <p role="alert" style={{ color:"var(--accent)" }}>{error}</p>}
        {!loading && !error && <>
          <div className="workspace-grid">
            <section className="workspace-panel">
              <h2>Predictions</h2>
              <strong style={{ color:"var(--accent)", fontSize:"40px" }}>{predictionCount}</strong>
              <p className="page-copy">Predictions owned by this account</p>
              <Link className="button button-primary" href="/workspace">Upload spectrogram</Link>
            </section>
            <section className="workspace-panel">
              <h2>Saved analyses</h2>
              <strong style={{ color:"var(--accent)", fontSize:"40px" }}>{analysisCount}</strong>
              <p className="page-copy">Most recent saved records</p>
              <Link className="button button-secondary" href="/history">Open history</Link>
            </section>
          </div>
          <h2 style={{ marginTop:"32px" }}>Recent results</h2>
          {history.length === 0 && <p className="page-copy">No predictions yet.</p>}
          {history.map((item) => <article className="phase-panel" key={item.id}>
            <strong>{classLabel(item.class_id)}</strong>
            <p>{(item.confidence * 100).toFixed(2)}% confidence · {item.model_version}</p>
          </article>)}
        </>}
      </main>
      <Footer />
    </div>
  );
}
