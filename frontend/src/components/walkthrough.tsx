"use client";

import { useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import home from "@/app/home.module.css";
import chapters from "./flow.json";
import styles from "./walkthrough.module.css";

export function Walkthrough() {
  const player = useRef<HTMLVideoElement>(null);
  const [step, setStep] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  function jump(index: number) {
    if (index !== step && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPrevious(step);
    }
    setStep(index);
    const video = player.current;
    if (video) {
      video.pause();
      // Show the completed diagram when a chapter is selected manually.
      video.currentTime = chapters[index].time + 4;
    }
  }

  return (
    <section id="how-it-works" className={styles.workflow} aria-labelledby="flow-title">
      <div className={`container ${styles.grid}`}>
        <div>
          <p className={home.kicker}>How it works</p>
          <h2 id="flow-title">From sound to <span className="teal-word">gesture.</span></h2>
          {chapters.map((chapter, i) => (
            <button key={chapter.time} className={styles.step} aria-current={i === step ? "step" : undefined}
              onClick={() => jump(i)} type="button">
              <span>0{i + 1}</span>{chapter.title}<ArrowRight size={18} aria-hidden="true" />
            </button>
          ))}
        </div>
        <figure>
          <div className={styles.screen}>
            {failed ? (
              <div role="img" aria-label={chapters[step].title} className={styles.media}
                key={step} style={{ backgroundImage: `url(/motion/flow-${step}.webp)` }} />
            ) : (
              <video ref={player} className={styles.media} aria-label="Recorded gesture example, silent, 25 seconds"
                controls playsInline muted preload="metadata" poster="/motion/flow-0.webp" src="/motion/flow.mp4"
                onError={() => setFailed(true)}
                onTimeUpdate={event => {
                  const seconds = event.currentTarget.currentTime;
                  setStep(chapters.filter(item => item.time <= seconds).length - 1);
                }} />
            )}
            {previous !== null && (
              <div key={previous} className={styles.previous} aria-hidden="true"
                style={{backgroundImage: `url(/motion/flow-${previous}.webp)`}}
                onAnimationEnd={() => setPrevious(null)} />
            )}
          </div>
          <figcaption aria-live="polite">
            <strong>Recorded example · {chapters[step].title}</strong>
            <p>{chapters[step].detail}</p>
            <small>Adapted from <a href="https://github.com/ISAC-GROUP/ISAC-Gesture">ISAC-GROUP’s gesture dataset</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
