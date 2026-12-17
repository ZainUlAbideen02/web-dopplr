import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { StatusBadge } from "@/components/status-badge";

export default function ModelPage() {
  return (
    <div className="shell">
      <Navbar />
      <main className="container page">
        <StatusBadge label="SSG · public architecture" />
        <h1>Model documentation</h1>
        <p className="page-copy">
          DOPPLR evaluates saved spectrogram images with a three-stage convolutional
          baseline and a two-channel EfficientNet-B0 comparison. Physical gesture names
          remain unverified; numeric folder IDs 0–6 are the only labels used today.
        </p>
        <div className="phase-panel">
          <div className="eyebrow">Versioned design</div>
          <p>112 × 112 RGB input · R − B contrast · luminance · 3 × 3 smoothing ·
            row and outer-column median correction · scale factor 4.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
