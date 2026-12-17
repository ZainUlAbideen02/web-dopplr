"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2, Pause, Play, RotateCcw } from "lucide-react";
import home from "@/app/home.module.css";
import chapters from "./flow.json";
import styles from "./walkthrough.module.css";

const starts = chapters.map((_, i) => chapters.slice(0, i).reduce((sum, c) => sum + c.duration, 0));
const duration = chapters.reduce((sum, c) => sum + c.duration, 0);
const clock = (time: number) => `0:${String(Math.floor(time)).padStart(2, "0")}`;

export function Walkthrough() {
  const player = useRef<HTMLVideoElement & { webkitEnterFullscreen?: () => void }>(null);
  const resume = useRef(false);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const step = starts.findLastIndex(start => start <= time);
  const chapter = chapters[step];

  useEffect(() => {
    const video = player.current;
    if (failed || !video) return;
    // The browser may already have tried to load metadata before hydration.
    if (video.error) {
      queueMicrotask(() => setFailed(true));
      return;
    }
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let visible = false;
    function sync() {
      if (!video) return;
      if (visible && !document.hidden && resume.current) {
        // Autoplay can be blocked even for muted clips. Keep manual play available.
        void video.play().catch(() => {
          if (video.error) setFailed(true);
        });
      } else video.pause();
    }
    function preferences() {
      resume.current = !motion.matches && !connection?.saveData;
      sync();
    }
    preferences();
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .55;
      sync();
    }, { threshold: .55 });
    observer.observe(video);
    motion.addEventListener("change", preferences);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", preferences);
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [failed]);

  function toggle() {
    const video = player.current;
    if (!video) return;
    resume.current = video.paused;
    if (video.paused) {
      if (video.ended) video.currentTime = 0;
      void video.play().catch(() => setPlaying(false));
    } else video.pause();
  }

  function seek(seconds: number) {
    setTime(seconds);
    if (player.current) player.current.currentTime = seconds;
  }

  return (
    <section id="how-it-works" className={styles.workflow} aria-labelledby="flow-title">
      <div className="container">
        <figure className={styles.grid}>
          <header>
            <p className={home.kicker}>How it works</p>
            <h2 id="flow-title">From sound to <span className="teal-word">gesture.</span></h2>
          </header>
          <div className={styles.screen}>
            {failed ? (
              <div role="img" aria-label={chapter.title} className={styles.media}
                key={step} style={{ backgroundImage: `url(/motion/flow-${step}.webp)` }} />
            ) : (
              <>
                <video ref={player} className={styles.media} aria-label="Recorded gesture example, silent, 25 seconds"
                  aria-describedby="chapter-detail" playsInline muted preload="metadata"
                  poster="/motion/flow-0.webp" src="/motion/flow.mp4"
                  onError={() => setFailed(true)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
                  onEnded={() => { resume.current = false; }}
                  onTimeUpdate={event => setTime(event.currentTarget.currentTime)}
                  onClick={toggle} />
                <div className={styles.controls}>
                  <button type="button" onClick={toggle}
                    aria-label={playing ? "Pause walkthrough" : time >= duration ? "Replay walkthrough" : "Play walkthrough"}>
                    {playing ? <Pause /> : time >= duration ? <RotateCcw /> : <Play />}
                  </button>
                  <span>{clock(time)}</span>
                  <input type="range" min="0" max={duration} step=".1" value={time} aria-label="Walkthrough position"
                    aria-valuetext={clock(time)} onChange={event => seek(Number(event.target.value))}
                    style={{backgroundSize: `${100 * time / duration}% 3px, 100% 3px`}} />
                  <span>{clock(duration)}</span>
                  <button type="button" aria-label="Full screen" onClick={() => {
                    const screen = player.current?.parentElement;
                    if (document.fullscreenElement) void document.exitFullscreen();
                    else if (document.fullscreenEnabled && screen) void screen.requestFullscreen();
                    else player.current?.webkitEnterFullscreen?.();
                  }}><Maximize2 /></button>
                </div>
              </>
            )}
          </div>
          <figcaption aria-live={playing ? "off" : "polite"}>
            {chapters.map(({title, detail}, i) => (
              <div className={styles.copy} key={title} aria-hidden={step !== i}>
                <h3><span className="sr-only">Recorded example · </span>{title}</h3>
                <p id={step === i ? "chapter-detail" : undefined}>{detail}</p>
              </div>
            ))}
          </figcaption>
        </figure>
        <div className={styles.chapters} role="group" aria-label="Walkthrough chapters">
          {chapters.map(({ title, label, duration }, i) => (
            <button key={title} aria-current={i === step ? "step" : undefined}
              aria-label={`0${i + 1} ${title}`} type="button"
              onClick={() => seek(starts[i] + (playing ? .4 : duration * .84))}>
              <span>0{i + 1}</span> {label}
            </button>
          ))}
        </div>
        <p className={styles.source}>Adapted from <a href="https://github.com/ISAC-GROUP/ISAC-Gesture">ISAC-GROUP’s ISAC-Gesture</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
      </div>
    </section>
  );
}
