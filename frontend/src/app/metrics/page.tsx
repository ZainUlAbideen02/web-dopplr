"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, getToken } from "@/lib/api";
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
  roc?: Record<string,{ class_id:number; fpr:number[]; tpr:number[]; auc:number|null }>;
  model_version?: string;
  timestamp?: string;
  support?: number[];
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
    void api<Metrics>("/metrics").then((result) => {
      if (result.ok) setMetrics(result.data);
      else setError(result.detail);
    });
  }, [router]);

  const summary = metrics ? [
    { name:"Accuracy", value:metrics.accuracy },
    { name:"Precision", value:metrics.macro_precision },
    { name:"Recall", value:metrics.macro_recall },
    { name:"F1", value:metrics.macro_f1 },
  ] : [];
  function downloadCsv() {
    const token = getToken();
    if (!token) return;
    const url = `${process.env.NEXT_PUBLIC_REPORTS_URL ?? "http://127.0.0.1:4000"}/exports`;
    void fetch(url, { headers:{ Authorization:`Bearer ${token}` } })
      .then(async (response) => {
        if (!response.ok) throw new Error("CSV export failed.");
        const blob = await response.blob();
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "dopplr-history.csv";
        link.click();
        URL.revokeObjectURL(link.href);
      }).catch((reason:Error) => setError(reason.message));
  }
  return (
    <div className="shell">
      <Navbar />
      <main className="container page">
        <div className="eyebrow">Held-out evaluation</div>
        <h1>Model metrics</h1>
        {metrics && <div className="phase-panel">
          <p>Model: {metrics.model_version ?? "custom_cnn-1.0"} · Evaluation: {String(metrics.timestamp ?? "Recorded")}</p>
          <p>Test support: {(metrics.support ?? metrics.per_class.map((item)=>item.support)).join(", ")}</p>
          <button className="button button-secondary" type="button" onClick={downloadCsv}>Download CSV history</button>
        </div>}
        {error && <p role="alert" style={{ color:"#ffaaa5" }}>{error}</p>}
        {!metrics && !error && <p role="status">Loading live metrics...</p>}
        {metrics && <div className="workspace-grid">
          <section className="workspace-panel" aria-label="Metric summary chart">
            <h2>Macro metrics</h2>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={summary}><CartesianGrid stroke="#1e3650" /><XAxis dataKey="name" /><YAxis domain={[0,1]} /><Tooltip /><Bar dataKey="value" fill="#62f4d6" /></BarChart>
            </ResponsiveContainer>
          </section>
          <section className="workspace-panel" aria-label="One-vs-rest ROC curves">
            <h2>One-vs-rest ROC curves</h2>
            {metrics.roc ? Object.values(metrics.roc).map((curve) => (
              <div key={curve.class_id} style={{ marginTop:"16px" }}>
                <strong>Class {curve.class_id} · AUC {curve.auc?.toFixed(4) ?? "n/a"}</strong>
                <ResponsiveContainer width="100%" height={180}>
                  <LineChart data={curve.fpr.map((fpr,index)=>({fpr,tpr:curve.tpr[index]}))}>
                    <CartesianGrid stroke="#1e3650" />
                    <XAxis dataKey="fpr" type="number" domain={[0,1]} label={{value:"False positive rate",position:"insideBottom",offset:-2}} />
                    <YAxis dataKey="tpr" type="number" domain={[0,1]} label={{value:"True positive rate",angle:-90,position:"insideLeft"}} />
                    <Tooltip />
                    <Line type="linear" dataKey="tpr" stroke="#62f4d6" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )) : <p>ROC points are unavailable for this evaluation.</p>}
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
