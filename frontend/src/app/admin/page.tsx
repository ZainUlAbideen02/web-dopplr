"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { api } from "@/lib/api";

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

  async function load() {
    const [usersResult, logsResult, predictionsResult, modelResult] = await Promise.all([
      api<{items:AdminUser[]}>("/admin/users"),
      api<{items:AdminLog[]}>("/admin/logs"),
      api<{items:AdminPrediction[]}>("/admin/predictions"),
      api<ModelInfo>("/model"),
    ]);
    if (!usersResult.ok) { setError(usersResult.detail); return; }
    setUsers(usersResult.data.items);
    if (logsResult.ok) setLogs(logsResult.data.items);
    if (predictionsResult.ok) setPredictions(predictionsResult.data.items);
    if (modelResult.ok) setModel(modelResult.data);
  }
  useEffect(() => {
    if (!localStorage.getItem("dopplr_token")) {
      router.replace("/login?next=/admin");
      return;
    }
    queueMicrotask(() => void load());
  }, [router]);

  async function reload() {
    setStatus("Reloading...");
    const result = await api<{ reloaded:boolean; model_version:string }>("/admin/model/reload", { method:"POST" });
    setStatus(result.ok ? `Reloaded ${result.data.model_version}` : result.detail);
  }
  async function evaluate() {
    setStatus("Evaluation running...");
    const result = await api<{ status:string }>("/admin/pipeline/evaluate", { method:"POST" });
    setStatus(result.ok ? "Evaluation running in a bounded background job." : result.detail);
  }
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
        {error && <p role="alert" style={{ color:"#ffaaa5" }}>{error}</p>}
        {model && <section className="phase-panel">
          <h2>Active model</h2>
          <p>{model.model_version} · {model.architecture} · SHA-256 {model.artifact_sha256}</p>
          <button className="button button-primary" type="button" onClick={() => void reload()}>Reload verified model</button>
          <button className="button button-secondary" type="button" onClick={() => void evaluate()} style={{ marginLeft:"8px" }}>Recompute evaluation</button>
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
        </section>
        <section className="phase-panel">
          <h2>Prediction logs</h2>
          {predictions.map((item) => <p key={item.id}>Owner {item.owner_id} · Gesture {item.class_id} · {item.model_version}</p>)}
        </section>
        <section className="phase-panel">
          <h2>Audit history</h2>
          {logs.map((item) => <p key={item.id}>{item.action} · {item.created_at}</p>)}
        </section>
      </main>
      <Footer />
    </div>
  );
}
