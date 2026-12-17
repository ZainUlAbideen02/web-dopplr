import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ParticleHero } from "@/components/particle-hero";

export default function Home() {
  return (
    <div className="shell">
      <Navbar />
      <main>
        <div className="container">
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero-copy-block">
              <div className="eyebrow">Acoustic gesture recognition</div>
              <h1 id="hero-title">See sound.<br />Read motion.</h1>
              <p className="hero-copy">Upload an acoustic spectrogram to classify a hand gesture with deep learning.</p>
              <div className="hero-actions">
                <a className="button button-primary" href="/workspace">Open workspace <span aria-hidden="true">→</span></a>
              </div>
            </div>
            <ParticleHero />
          </section>
        </div>
        <section className="workflow">
          <div className="container">
            <ol className="landing-steps" aria-label="DOPPLR workflow">
              <li><span>01</span>Upload a spectrogram</li>
              <li><span>02</span>Identify the gesture</li>
              <li><span>03</span>Review class probabilities</li>
            </ol>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
