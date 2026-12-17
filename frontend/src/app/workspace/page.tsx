"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export default function WorkspacePage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("dopplr_token")) {
      router.replace("/login");
      return;
    }
    queueMicrotask(() => setAuthorized(true));
  }, [router]);

  if (!authorized) return null;
  return (
    <div className="shell">
      <Navbar />
      <main className="container workspace-page">
        <div className="eyebrow">Workspace</div>
        <h1>Analyze a spectrogram</h1>
        <div className="workspace-grid">
          <section className="workspace-panel" aria-label="Spectrogram input">
            <div className="workspace-drop">
              <div>
                <div style={{ fontSize: "40px", color: "var(--accent)" }} aria-hidden="true">↑</div>
                <strong>Drop a spectrogram here</strong><br />
                <button className="button button-primary" type="button" style={{ marginTop: "24px" }}>Choose image</button>
              </div>
            </div>
          </section>
          <aside className="workspace-panel" aria-label="Prediction">
            <h2>Prediction</h2>
            <div className="workspace-placeholder">
              <strong>Waiting for an image</strong>
              <p>Your gesture class and confidence scores will appear here after analysis.</p>
            </div>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
