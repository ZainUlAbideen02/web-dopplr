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
        <section className="phase-panel" aria-label="Training pipeline">
          <div className="eyebrow">Training pipeline</div>
          <ol className="landing-steps" style={{ gridTemplateColumns:"repeat(5, 1fr)" }}>
            <li><span>01</span>Gather 1,820 PNGs</li>
            <li><span>02</span>Clean and group</li>
            <li><span>03</span>Extract 2 × 112 features</li>
            <li><span>04</span>Train on seed 335</li>
            <li><span>05</span>Evaluate 364 held-out images</li>
          </ol>
          <p>Custom CNN and EfficientNet-B0 compare the same two-channel input. Validation macro F1 selected custom_cnn-1.0, which achieved 351/364 correct predictions.</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
