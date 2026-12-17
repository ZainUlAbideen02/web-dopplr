import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ParticleHero } from "@/components/particle-hero";
import { Walkthrough } from "@/components/walkthrough";

export default function Home() {
  return (
    <div className="shell">
      <Navbar />
      <main>
        <div className="container">
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero-copy-block">
              <div className="eyebrow">Acoustic gesture recognition</div>
              <h1 id="hero-title">See sound.<br />Read <span className="teal-word">motion.</span></h1>
              <p className="hero-copy">Upload an acoustic spectrogram to classify a hand gesture with deep learning.</p>
              <div className="hero-actions">
                <a className="button button-primary" href="/workspace">Open workspace <span aria-hidden="true">→</span></a>
                <a className="button button-secondary" href="#how-it-works">How it works</a>
              </div>
            </div>
            <ParticleHero />
          </section>
        </div>
        <Walkthrough />
      </main>
      <Footer />
    </div>
  );
}
