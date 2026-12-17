import { ArrowUpRight, Plus } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ParticleHero } from "@/components/particle-hero";
import { SignalStory } from "@/components/signal-story";
import { Walkthrough } from "@/components/walkthrough";
import styles from "./home.module.css";

const questions = [
  ["What should I upload?", "Use a PNG, JPEG or WebP image of a single acoustic gesture, up to 5 MB. A spectrogram shows how sound frequencies change over time. DOPPLR works with saved images, so you don’t need a microphone or camera."],
  ["What does a gesture number mean?", "Each number from 0 to 6 matches a folder in the ISAC-Gesture dataset. We keep the original numbers because the physical hand movement for each folder hasn’t been verified."],
  ["Is confidence the same as accuracy?", "Confidence is the score the model gives one prediction. In the walkthrough, class 0 gets 80.8%. Accuracy measures how often the model was right across a whole set of labeled images."],
  ["Where do my results go?", "Your prediction history records the result, time and model version. Sign in to revisit predictions, save an analysis with your own notes, or export your history as a CSV from the metrics page."],
];

export default function Home() {
  return (
    <div className={`shell ${styles.landing}`}>
      <Navbar />
      <main className={styles.home}>
        <SignalStory />
        <Walkthrough />
        <section className={`container ${styles.section}`} id="results" aria-labelledby="results-title">
          <div>
            <p className={styles.kicker}>Model performance</p>
            <h2 id="results-title">How accurate is <span className="teal-word">DOPPLR?</span></h2>
            <p>We set aside 364 of the 1,820 images for testing. Our custom CNN identified the correct class in 351 of them.</p>
            <p>These gestures came from people represented in training. Performance on new people or devices is still unknown.</p>
            <a className={styles.link} href="/model">Explore the model <ArrowUpRight size={18} /></a>
          </div>
          <figure className={styles.figure}>
            <div><strong>96.43<span className="teal-word">%</span></strong> Test accuracy</div>
            <svg viewBox="0 0 280 130" role="img" aria-label="351 correct classifications and 13 errors grouped by outcome">
              {Array.from({length: 364}, (_, i) =>
                <circle key={i} cx={5 + (i % 28) * 10} cy={5 + Math.floor(i / 28) * 10} r="2.9"
                  fill={i < 351 ? "var(--accent)" : "none"} stroke={i < 351 ? "none" : "var(--heading)"} />
              )}
            </svg>
            <figcaption><span>351 correct</span><span>13 incorrect</span></figcaption>
          </figure>
        </section>
        <section className={`container ${styles.section}`} id="faq" aria-labelledby="faq-title">
          <div>
            <p className={styles.kicker}>FAQ</p>
            <h2 id="faq-title">Before you <span className="teal-word">start.</span></h2>
            <ParticleHero />
          </div>
          <div className={styles.faq}>
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}<Plus size={20} aria-hidden="true" /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
