"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { api } from "@/lib/api";
import { classLabel } from "@/lib/class-patterns";

export default function HistoryPage() {
  const router = useRouter();
  type Prediction = { id:string; class_id:number; confidence:number; model_version:string };
  type Analysis = { id:string; title:string; notes:string };
  const [items, setItems] = useState<Prediction[]>([]);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [predictionId, setPredictionId] = useState("");

  const load = useCallback(async (nextPage=page) => {
    const result = await api<{items:Prediction[];total:number}>(`/history?page=${nextPage}&page_size=20`);
    if (result.ok) {
      setItems(result.data.items);
      setTotal(result.data.total);
      setPage(nextPage);
    } else setError(result.detail);
    const saved = await api<{items:Analysis[]}>("/analyses?page=1&page_size=20");
    if (saved.ok) setAnalyses(saved.data.items);
  }, [page]);
  useEffect(() => {
    if (!localStorage.getItem("dopplr_token")) {
      router.replace("/login?next=/history");
      return;
    }
    queueMicrotask(() => void load(1));
  }, [load, router]);

  async function save(event:React.FormEvent) {
    event.preventDefault();
    const result = await api("/analyses", { method:"POST", body:JSON.stringify({
      title: title.trim(),
      notes: notes.trim(),
      prediction_id: predictionId || null,
    }) });
    if (!result.ok) { setError(result.detail); return; }
    setTitle(""); setNotes(""); setPredictionId("");
    await load(page);
  }
  async function removeAnalysis(id:string) {
    if (!window.confirm("Delete this saved analysis?")) return;
    const result = await api(`/analyses/${id}`, { method:"DELETE" });
    if (!result.ok) { setError(result.detail); return; }
    await load(page);
  }
  return (
    <div className="shell">
      <Navbar />
      <main className="container page">
        <div className="eyebrow">Prediction history</div>
        <h1>Your analyses</h1>
        {error && <p role="alert" style={{ color:"var(--accent)" }}>{error}</p>}
        <section className="phase-panel">
          <h2>Save an analysis</h2>
          <form onSubmit={save}>
            <label htmlFor="analysis-title">Title</label>
            <input id="analysis-title" value={title} maxLength={120} onChange={(event)=>setTitle(event.target.value)} required />
            <label htmlFor="analysis-notes">Notes</label>
            <textarea id="analysis-notes" value={notes} maxLength={5000} onChange={(event)=>setNotes(event.target.value)} style={{ width:"100%", minHeight:"96px", background:"var(--ink)", color:"var(--heading)", border:"1px solid var(--line)", borderRadius:"8px", padding:"12px" }} />
            <label htmlFor="prediction-id">Prediction ID (optional)</label>
            <input id="prediction-id" value={predictionId} onChange={(event)=>setPredictionId(event.target.value)} />
            <button className="button button-primary" type="submit">Save analysis</button>
          </form>
        </section>
        <h2>Predictions</h2>
        {items.length === 0 && <p className="page-copy">No predictions yet.</p>}
        {items.map((item) => <article className="phase-panel" key={item.id}>
          <strong>{classLabel(item.class_id)}</strong>
          <p>{(item.confidence * 100).toFixed(2)}% · {item.model_version}</p>
          <small>{item.id}</small>
        </article>)}
        <div style={{ display:"flex", gap:"8px", marginTop:"16px" }}>
          <button className="button button-secondary" type="button" disabled={page <= 1} onClick={() => void load(page - 1)}>Previous</button>
          <span style={{ alignSelf:"center" }}>Page {page} · {total} records</span>
          <button className="button button-secondary" type="button" disabled={page * 20 >= total} onClick={() => void load(page + 1)}>Next</button>
        </div>
        <h2 style={{ marginTop:"32px" }}>Saved analyses</h2>
        {analyses.map((item) => <article className="phase-panel" key={item.id}>
          <strong>{item.title}</strong>
          <p>{item.notes || "No notes"}</p>
          <button className="button button-secondary" type="button" onClick={() => void removeAnalysis(item.id)}>Delete</button>
        </article>)}
      </main>
      <Footer />
    </div>
  );
}
