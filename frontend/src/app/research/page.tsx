"use cache";

import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { StatusBadge } from "@/components/status-badge";
import { cacheLife } from "next/cache";

export default async function ResearchPage() {
  cacheLife("hours");
  return (
    <div className="shell">
      <Navbar />
      <main className="container page">
        <StatusBadge label="ISR · revalidates hourly" />
        <h1>Research context</h1>
        <p className="page-copy">
          The pinned ISAC-Gesture source describes a public acoustic gesture collection.
          The current project scope starts after spectrogram rendering: no live audio,
          webcam or physical velocity measurement is claimed.
        </p>
        <div className="phase-panel">
          <div className="eyebrow">Dataset status</div>
          <p>The public inventory is referenced, but instructor approval and final local
            artifact acquisition remain academic evidence to be recorded honestly.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
