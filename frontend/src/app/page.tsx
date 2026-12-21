import Image from "next/image";
import { ArrowUpRight, Plus } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { SignalStory } from "@/components/signal-story";
import { Walkthrough } from "@/components/walkthrough";
import styles from "./home.module.css";

const questions = [
  ["What should I upload?", "Choose a PNG, JPEG or WebP spectrogram up to 5 MB. It should show a single hand gesture, with time along the horizontal axis and frequency along the vertical axis."],
  ["Do I need a microphone or camera?", "No. DOPPLR reads a saved spectrogram image. It doesn’t record live sound or video."],
  ["What does a gesture number mean?", "Each number from 0 to 6 matches a folder in the ISAC-Gesture dataset. Pattern names describe the visible class-average spectrograms, not verified hand movements. The source does not establish a folder-to-movement mapping; our research page explains the evidence."],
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
        <section className={`container ${styles.section} ${styles.results}`} id="results" aria-labelledby="results-title">
          <div>
            <p className={styles.kicker}>Model performance</p>
            <h2 id="results-title">How accurate is <span className="teal-word">DOPPLR?</span></h2>
            <p>Each dot represents one test image. The model identified the correct gesture class in 351 of 364 images.</p>
            <p>The same participants also appeared in training. We still need to test how well the model works for new people and devices.</p>
            <a className={styles.link} href="/research#findings">Read the findings <ArrowUpRight size={18} /></a>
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
        <section className={`container ${styles.faq}`} id="faq" aria-labelledby="faq-title">
          <header>
            <p className={styles.kicker}>FAQ</p>
            <h2 id="faq-title">Before you <span className="teal-word">start.</span></h2>
          </header>
          <div>
            {questions.map(([question, answer]) => (
              <details key={question} name="questions">
                <summary>{question}<Plus size={20} aria-hidden="true" /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section className={`container ${styles.section} ${styles.invitation}`} aria-labelledby="try-title">
          <div>
            <h2 id="try-title">Try your own <span className="teal-word">signal.</span></h2>
            <p>Upload a spectrogram to compare all seven scores and save your result.</p>
            <a href="/workspace">Try the workspace <ArrowUpRight size={19} /></a>
          </div>
          <div className={styles.hand} aria-hidden="true">
            <Image src="/motion/gesture.webp" width={1402} height={1122} alt="" unoptimized />
            <i /><i />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
