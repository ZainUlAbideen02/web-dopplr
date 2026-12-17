import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Navbar } from "./navbar";
import { Footer } from "./footer";
import styles from "./study.module.css";

type StudyProps = {
  topic: "model" | "research";
  intro: string;
  stats: [string, string][];
  children: React.ReactNode;
};

export function Study({ topic, intro, stats, children }: StudyProps) {
  const model = topic === "model";
  return (
    <div className="shell">
      <Navbar />
      <main className={styles.study}>
        <div className="container">
          <header className={styles.hero}>
            <div>
              <p className={styles.label}>{model ? "Model documentation" : "Research study"}</p>
              <h1>{model ? "Inside the" : "Behind the"}<br />
                <span className="teal-word">{model ? "network." : "results."}</span>
              </h1>
              <p className={styles.lead}>{intro}</p>
              <div className={styles.actions}>
                <a className="button button-primary" href={model ? "#layers" : "#classes"}>
                  {model ? "Explore layers" : "Explore classes"} <ArrowDown size={18} />
                </a>
                <Link href={model ? "/workspace" : "#findings"}>
                  {model ? "Open workspace" : "View findings"} {model ? <ArrowUpRight size={18} /> : <ArrowDown size={18} />}
                </Link>
              </div>
            </div>
            <div className={model ? styles.stack : styles.landscape} aria-hidden="true">
              <Image src={`/study/${topic}.webp`} alt="" priority unoptimized
                width={model ? 1402 : 1536} height={model ? 1122 : 1024} />
            </div>
          </header>
          <dl className={styles.stats}>
            {stats.map(([name, value]) => (
              <div key={name}><dt>{name}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function StudyLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link className={styles.link} href={href}>{children}<ArrowUpRight size={18} /></Link>;
}

export function SourceNote() {
  return (
    <p className={styles.source}>
      Figures adapted from <a href="https://github.com/ISAC-GROUP/ISAC-Gesture/tree/c55df38586e887ba409e1fa24868566710bce938/gestures">ISAC-GROUP’s ISAC-Gesture dataset</a> under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
    </p>
  );
}
