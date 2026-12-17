import Link from "next/link";
import { ArrowUp, ArrowUpRight, AudioLines } from "lucide-react";
import styles from "./footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.columns}>
          <div className={styles.brand}>
            <Link className="wordmark" href="/" aria-label="DOPPLR homepage">
              <AudioLines size={34} strokeWidth={2.4} /> DOPPLR
            </Link>
            <p>Acoustic gesture recognition from a single spectrogram.</p>
          </div>
          <nav aria-label="Application">
            <h2>Workspace</h2>
            <Link href="/workspace">Analyze an image</Link>
            <Link href="/history">Prediction history</Link>
            <Link href="/metrics">Model metrics</Link>
          </nav>
          <nav aria-label="Learn about DOPPLR">
            <h2>Learn</h2>
            <Link href="/#how-it-works">Walkthrough</Link>
            <Link href="/model">Model details</Link>
            <Link href="/research">Research notes</Link>
            <Link href="/#faq">FAQs</Link>
          </nav>
          <nav aria-label="Project resources">
            <h2>Resources</h2>
            <a href="https://github.com/ZainUlAbideen02/web-dopplr">GitHub <ArrowUpRight size={15} /></a>
            <a href="https://github.com/ISAC-GROUP/ISAC-Gesture">ISAC-Gesture <ArrowUpRight size={15} /></a>
          </nav>
        </div>
        <div className={styles.base}>
          <span>© 2026 DOPPLR</span>
          <a href="#top">Back to top <ArrowUp size={16} /></a>
        </div>
      </div>
    </footer>
  );
}
