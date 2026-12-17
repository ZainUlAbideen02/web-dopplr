"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

type Metrics = {
  accuracy: number;
  macro_precision: number;
  macro_recall: number;
  macro_f1: number;
  roc_auc_ovr_macro: number;
  confusion_matrix: number[][];
  per_class: Array<{ class_id:number; precision:number; recall:number; f1:number; support:number }>;
};

export default function MetricsPage() {
  const router = useRouter();
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const token = localStorage.getItem("dopplr_token");
    if (!token) {
      router.replace("/login");
      return;
    }
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000"}/metrics`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }).then(async (response) => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.detail ?? "Metrics unavailable.");
      setMetrics(body);
    }).catch((reason: Error) => setError(reason.message));
  }, [router]);

  const summary = metrics ? [
    { name:"Accuracy", value:metrics.accuracy },
    { name:"Precision", value:metrics.macro_precision },
    { name:"Recall", value:metrics.macro_recall },
    { name:"F1", value:metrics.macro_f1 },
  ] : [];
  const roc = metrics?.per_class.map((item) => ({
    name:`${item.class_id}`,
    f1:item.f1,
  })) ?? [];
  return (
    <div className="shell">
      <Navbar />
      <main className="container page">
        <div className="eyebrow">Held-out evaluation</div>
        <h1>Model metrics</h1>
        {error && <p role="alert" style={{ color:"#ffaaa5" }}>{error}</p>}
        {!metrics && !error && <p role="status">Loading live metrics...</p>}
        {metrics && <div className="workspace-grid">
          <section className="workspace-panel" aria-label="Metric summary chart">
            <h2>Macro metrics</h2>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={summary}><CartesianGrid stroke="#1e3650" /><XAxis dataKey="name" /><YAxis domain={[0,1]} /><Tooltip /><Bar dataKey="value" fill="#62f4d6" /></BarChart>
            </ResponsiveContainer>
          </section>
          <section className="workspace-panel" aria-label="ROC and class chart">
            <h2>Per-class F1</h2>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={roc}><CartesianGrid stroke="#1e3650" /><XAxis dataKey="name" /><YAxis domain={[0,1]} /><Tooltip /><Line type="monotone" dataKey="f1" stroke="#62f4d6" /></LineChart>
            </ResponsiveContainer>
          </section>
          <section className="workspace-panel" aria-label="Confusion matrix">
            <h2>Confusion matrix</h2>
            <div style={{ display:"grid", gridTemplateColumns:`repeat(${metrics.confusion_matrix.length}, minmax(32px, 48px))`, gap:"4px", maxWidth:"100%", overflow:"hidden" }}>
              {metrics.confusion_matrix.flat().map((value, index) => <span key={index} style={{ width:"100%", aspectRatio:"1", display:"grid", placeItems:"center", background:"#07121d", border:"1px solid var(--line)" }}>{value}</span>)}
            </div>
          </section>
        </div>}
      </main>
      <Footer />
    </div>
  );
}
