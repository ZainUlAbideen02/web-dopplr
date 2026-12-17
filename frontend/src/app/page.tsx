import { Activity, Braces, ShieldCheck } from "lucide-react";
import { FeatureCard } from "@/components/feature-card";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { SectionHeading } from "@/components/section-heading";
import { SpectrogramVisual } from "@/components/spectrogram-visual";

export default function Home() {
  return (
    <div className="shell">
      <Navbar />
      <main>
        <div className="container">
          <section className="hero" aria-labelledby="hero-title">
            <div>
              <div className="eyebrow">Acoustic gesture intelligence</div>
              <h1 id="hero-title">Sound leaves a shape. <span>DOPPLR reads it.</span></h1>
              <p className="hero-copy">
                An end-to-end academic application for recognizing presegmented Doppler
                spectrograms with PyTorch, FastAPI and MongoDB.
              </p>
              <div className="hero-actions">
                <a className="button button-primary" href="/model">Explore the model</a>
                <a className="button button-secondary" href="/research">Review the research</a>
              </div>
            </div>
            <SpectrogramVisual />
          </section>
        </div>
        <section className="workflow" id="workflow">
          <div className="container">
            <SectionHeading
              eyebrow="One coherent workflow"
              title="From image to evidence."
              copy="DOPPLR is being built around one protected classification workflow: upload a spectrogram, inspect the prediction and retain the analysis."
            />
            <div className="feature-grid">
              <FeatureCard
                icon={<Braces size={20} aria-hidden="true" />}
                title="Validated input"
                copy="Saved spectrograms are decoded, size-checked and converted into the model's documented two-channel feature contract."
              />
              <FeatureCard
                icon={<Activity size={20} aria-hidden="true" />}
                title="Measured inference"
                copy="The future workspace will expose class probabilities and model version, never an invented or projected result."
              />
              <FeatureCard
                icon={<ShieldCheck size={20} aria-hidden="true" />}
                title="Private by design"
                copy="Account, history and analysis operations will remain server-authorized with role checks in FastAPI."
              />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
