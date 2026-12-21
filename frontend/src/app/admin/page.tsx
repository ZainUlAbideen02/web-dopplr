"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { api } from "@/lib/api";
import { classLabel } from "@/lib/class-patterns";

export default function AdminPage() {
  const router = useRouter();
  type AdminUser = { id:string; email:string; role:string; disabled:boolean };
  type AdminLog = { id:string; action:string; created_at:string };
  type AdminPrediction = { id:string; owner_id:string; class_id:number; model_version:string };
  type ModelInfo = { model_version:string; architecture:string; artifact_sha256:string };
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [predictions, setPredictions] = useState<AdminPrediction[]>([]);
  const [model, setModel] = useState<ModelInfo|null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [userTotal, setUserTotal] = useState(0);
  const [predictionPage, setPredictionPage] = useState(1);
  const [predictionTotal, setPredictionTotal] = useState(0);
  const [logPage, setLogPage] = useState(1);
  const [logTotal, setLogTotal] = useState(0);
  const [evaluationStatus, setEvaluationStatus] = useState("idle");

  const load = useCallback(async () => {
    const [usersResult, logsResult, predictionsResult, modelResult] = await Promise.all([
      api<{items:AdminUser[];total:number}>(`/admin/users?page=${userPage}&page_size=20`),
      api<{items:AdminLog[];total:number}>(`/admin/logs?page=${logPage}&page_size=20`),
      api<{items:AdminPrediction[];total:number}>(`/admin/predictions?page=${predictionPage}&page_size=20`),
      api<ModelInfo>("/model"),
    ]);
    if (!usersResult.ok) { setError(usersResult.detail); return; }
    setUsers(usersResult.data.items);
    setUserTotal(usersResult.data.total);
    if (logsResult.ok) { setLogs(logsResult.data.items); setLogTotal(logsResult.data.total); }
    if (predictionsResult.ok) { setPredictions(predictionsResult.data.items); setPredictionTotal(predictionsResult.data.total); }
    if (modelResult.ok) setModel(modelResult.data);
  }, [logPage, predictionPage, userPage]);
  useEffect(() => {
    if (!localStorage.getItem("dopplr_token")) {
      router.replace("/login?next=/admin");
      return;
    }
    queueMicrotask(() => void load());
  }, [load, router]);

  async function reload() {
    setStatus("Reloading...");
    const result = await api<{ reloaded:boolean; model_version:string }>("/admin/model/reload", { method:"POST" });
    setStatus(result.ok ? `Reloaded ${result.data.model_version}` : result.detail);
  }
  async function evaluate() {
    setStatus("Evaluation running...");
    const result = await api<{ status:string }>("/admin/pipeline/evaluate", { method:"POST" });
    if (result.ok) setEvaluationStatus("running");
    else setStatus(result.detail);
  }
  useEffect(() => {
    if (evaluationStatus !== "running") return;
    let active = true;
    const timer = window.setInterval(() => {
      void api<{status:string;error:string|null}>("/admin/pipeline/evaluate/status").then((result) => {
        if (!active) return;
        if (!result.ok) return;
        setEvaluationStatus(result.data.status);
        if (result.data.status === "completed") {
          setStatus("Evaluation completed.");
          void load();
        } else if (result.data.status === "failed") {
          setStatus(result.data.error ?? "Evaluation failed.");
        }
      });
    }, 1500);
    return () => { active=false; window.clearInterval(timer); };
  }, [evaluationStatus, load]);
  async function updateUser(id:string, changes:Record<string, unknown>) {
    const result = await api(`/admin/users/${id}`, { method:"PUT", body:JSON.stringify(changes) });
    if (!result.ok) setError(result.detail);
    await load();
  }
  return (
    <div className="shell">
      <Navbar />
      <main className="container page">
        <div className="eyebrow">Administration</div>
        <h1>System operations</h1>
        {error && <p role="alert" style={{ color:"var(--accent)" }}>{error}</p>}
        {model && <section className="phase-panel">
          <h2>Active model</h2>
          <p>{model.model_version} · {model.architecture} · SHA-256 {model.artifact_sha256}</p>
          <div className="admin-actions">
            <button className="button button-primary" type="button" disabled={evaluationStatus==="running"} onClick={() => void reload()}>Reload verified model</button>
            <button className="button button-secondary" type="button" disabled={evaluationStatus==="running"} onClick={() => void evaluate()}>{evaluationStatus==="running" ? "Evaluation running..." : "Recompute evaluation"}</button>
          </div>
          {status && <p role="status">{status}</p>}
        </section>}
        <section className="phase-panel">
          <h2>Users</h2>
          {users.map((item) => <article key={item.id} style={{ borderTop:"1px solid var(--line)", padding:"16px 0" }}>
            <strong>{item.email}</strong>
            <p>{item.role} · {item.disabled ? "Disabled" : "Active"}</p>
            <button className="button button-secondary" type="button" onClick={() => void updateUser(item.id, { role:item.role === "admin" ? "user" : "admin" })}>Toggle role</button>
            <button className="button button-secondary" type="button" onClick={() => void updateUser(item.id, { disabled:!item.disabled })} style={{ marginLeft:"8px" }}>{item.disabled ? "Enable" : "Disable"}</button>
          </article>)}
          <div className="pagination">
            <button className="button button-secondary" type="button" disabled={userPage <= 1} onClick={() => setUserPage((value)=>Math.max(1,value-1))}>Previous users</button>
            <span>Page {userPage} · {userTotal} users</span>
            <button className="button button-secondary" type="button" disabled={userPage*20 >= userTotal} onClick={() => setUserPage((value)=>value+1)}>Next users</button>
          </div>
        </section>
        <section className="phase-panel">
          <h2>Prediction logs</h2>
          {predictions.map((item) => <p key={item.id}>Owner {item.owner_id} · {classLabel(item.class_id)} · {item.model_version}</p>)}
          <div className="pagination">
            <button className="button button-secondary" type="button" disabled={predictionPage <= 1} onClick={() => setPredictionPage((value)=>Math.max(1,value-1))}>Previous predictions</button>
            <span>Page {predictionPage} · {predictionTotal} predictions</span>
            <button className="button button-secondary" type="button" disabled={predictionPage*20 >= predictionTotal} onClick={() => setPredictionPage((value)=>value+1)}>Next predictions</button>
          </div>
        </section>
        <section className="phase-panel">
          <h2>Audit history</h2>
          {logs.map((item) => <p key={item.id}>{item.action} · {item.created_at}</p>)}
          <div className="pagination">
            <button className="button button-secondary" type="button" disabled={logPage <= 1} onClick={() => setLogPage((value)=>Math.max(1,value-1))}>Previous audit</button>
            <span>Page {logPage} · {logTotal} events</span>
            <button className="button button-secondary" type="button" disabled={logPage*20 >= logTotal} onClick={() => setLogPage((value)=>value+1)}>Next audit</button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
