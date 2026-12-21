"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { classLabel, CLASS_PATTERNS } from "@/lib/class-patterns";

export default function WorkspacePage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [prediction, setPrediction] = useState<{
    class_id: number;
    confidence: number;
    scores: number[];
    model_version: string;
  } | null>(null);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("dopplr_token")) {
      router.replace("/login");
      return;
    }
    queueMicrotask(() => setAuthorized(true));
  }, [router]);

  if (!authorized) return null;
  async function analyze(file: File) {
    if (loading) return;
    setError("");
    setPrediction(null);
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Choose a PNG, JPEG or WebP spectrogram.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("The image must be 5 MB or smaller.");
      return;
    }
    setPreview(URL.createObjectURL(file));
    setLoading(true);
    const form = new FormData();
    form.append("file", file);
    try {
      const token = localStorage.getItem("dopplr_token");
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000"}/predict`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.detail ?? "Prediction failed.");
        return;
      }
      setPrediction(body);
    } catch {
      setError("The prediction service is unavailable.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="shell">
      <Navbar />
      <main className="container workspace-page">
        <div className="eyebrow">Workspace</div>
        <h1>Analyze a spectrogram</h1>
        <div className="workspace-grid">
          <section className="workspace-panel" aria-label="Spectrogram input">
            <div className="workspace-drop"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const file = event.dataTransfer.files?.[0];
                if (file) void analyze(file);
              }}>
              {preview && <Image src={preview} alt="Selected spectrogram preview" width={420} height={220} unoptimized style={{ maxWidth:"100%", maxHeight:"220px", objectFit:"contain", marginBottom:"16px" }} />}
              <div>
                <div style={{ fontSize: "40px", color: "var(--accent)" }} aria-hidden="true">↑</div>
                <strong>Drop a spectrogram here</strong><br />
                <label className="button button-primary" style={{ marginTop: "24px", cursor:"pointer" }}>
                  Choose image
                  <input type="file" accept="image/png,image/jpeg,image/webp" style={{ position:"absolute", width:"1px", height:"1px", opacity:0 }}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void analyze(file);
                    }} />
                </label>
              </div>
            </div>
            {error && <p role="alert" style={{ color:"var(--accent)" }}>{error}</p>}
            {loading && <p role="status">Analyzing spectrogram...</p>}
          </section>
          <aside className="workspace-panel" aria-label="Prediction">
            <h2>Prediction</h2>
            {!prediction && !loading && <div className="workspace-placeholder">
              <strong>{error ? "Prediction unavailable" : "Waiting for an image"}</strong>
            </div>}
            {prediction && <div>
              <strong style={{ color:"var(--accent)", fontSize:"28px" }}>{classLabel(prediction.class_id)}</strong>
              <p>{(prediction.confidence * 100).toFixed(2)}% class confidence</p>
              <p>Each class has an assigned demo action. The original hand movements are unverified.</p>
              <p>Average pattern · {CLASS_PATTERNS[prediction.class_id]}</p>
              <p>Model: {prediction.model_version}</p>
              {prediction.scores.map((score, index) => (
                <div key={index} style={{ marginTop:"8px" }}>
                  <span>{classLabel(index)}: {(score * 100).toFixed(1)}%</span>
                  <div style={{ height:"6px", background:"var(--ink)", marginTop:"4px" }}>
                    <div style={{ height:"6px", width:`${score * 100}%`, background:"var(--accent)" }} />
                  </div>
                </div>
              ))}
              <button
                className="button button-secondary"
                type="button"
                style={{ marginTop:"16px" }}
                onClick={async () => {
                  setSaveMessage("");
                  const token = localStorage.getItem("dopplr_token");
                  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000"}/analyses`, {
                    method:"POST",
                    headers:{ "Content-Type":"application/json", Authorization:`Bearer ${token}` },
                    body:JSON.stringify({
                      title:`${classLabel(prediction.class_id)} analysis`,
                      notes:`${(prediction.confidence * 100).toFixed(2)}% confidence`,
                      prediction_id: null,
                    }),
                  });
                  setSaveMessage(response.ok ? "Analysis saved." : "Analysis could not be saved.");
                }}
              >Save analysis</button>
              {saveMessage && <p role="status">{saveMessage}</p>}
            </div>}
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
