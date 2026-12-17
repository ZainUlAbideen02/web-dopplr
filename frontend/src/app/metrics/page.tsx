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
        {error && <p role="alert" style={{ color:"var(--accent)" }}>{error}</p>}
        {!metrics && !error && <p role="status">Loading live metrics...</p>}
        {metrics && <div className="workspace-grid metrics-grid">
          <section className="workspace-panel metric-chart-panel" aria-label="Metric summary chart">
            <h2>Macro metrics</h2>
            <div className="metric-chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary} margin={{ top:8,right:8,bottom:8,left:8 }}>
                  <CartesianGrid stroke="var(--accent)" opacity={0.28} />
                  <XAxis dataKey="name" interval={0} tick={{ fill:"var(--heading)", fontSize:10 }} />
                  <YAxis domain={[0,1]} tickFormatter={(value)=>`${Math.round(value*100)}%`} tick={{ fill:"var(--heading)", fontSize:12 }} />
                  <Tooltip formatter={(value)=>`${(Number(value)*100).toFixed(2)}%`} />
                  <Bar dataKey="value" fill="var(--accent)" name="Score" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="workspace-panel metric-chart-panel" aria-label="One-vs-rest ROC curves">
            <h2>One-vs-rest ROC curves</h2>
            {metrics.roc ? Object.values(metrics.roc).map((curve) => (
              <div key={curve.class_id} style={{ marginTop:"16px" }}>
                <strong>Class {curve.class_id} · AUC {curve.auc?.toFixed(4) ?? "n/a"}</strong>
                <div className="metric-chart-wrap" style={{ height:"180px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={curve.fpr.map((fpr,index)=>({fpr,tpr:curve.tpr[index]}))}>
                    <CartesianGrid stroke="var(--accent)" opacity={0.28} />
                    <XAxis dataKey="fpr" type="number" domain={[0,1]} label={{value:"False positive rate",position:"insideBottom",offset:-2}} />
                    <YAxis dataKey="tpr" type="number" domain={[0,1]} label={{value:"True positive rate",angle:-90,position:"insideLeft"}} />
                    <Tooltip />
                    <Line type="linear" dataKey="tpr" stroke="var(--accent)" dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
                </div>
              </div>
            )) : <p>ROC points are unavailable for this evaluation.</p>}
          </section>
          <section className="workspace-panel" aria-label="Confusion matrix">
            <h2>Confusion matrix</h2>
            <p className="confusion-title">True class rows · predicted class columns</p>
            <div
              className="confusion-grid"
              role="table"
              aria-label="Confusion matrix: rows are true classes and columns are predicted classes"
            >
              <span className="confusion-axis" aria-hidden="true">T/P</span>
              {[0,1,2,3,4,5,6].map((column) => (
                <span className="confusion-axis" role="columnheader" key={column}>{column}</span>
              ))}
              {metrics.confusion_matrix.flatMap((row, trueClass) => [
                <span className="confusion-axis" role="rowheader" key={`row-${trueClass}`}>{trueClass}</span>,
                ...row.map((value, predictedClass) => (
                  <span
                    className="confusion-cell"
                    role="cell"
                    aria-label={`True class ${trueClass}, predicted class ${predictedClass}: ${value}`}
                    key={`${trueClass}-${predictedClass}`}
                  >{value}</span>
                )),
              ])}
            </div>
          </section>
        </div>}
      </main>
      <Footer />
    </div>
  );
}
