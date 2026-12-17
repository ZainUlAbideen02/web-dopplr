"use client";

import { ArrowDown, ArrowUpRight, AudioLines, Layers, Orbit, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createSignalField } from "./signal-field";
import styles from "./signal-story.module.css";

const scenes = ["signal", "dataset", "network", "prediction"] as const;

export function SignalStory() {
  const story = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(true);
  const [scene, setScene] = useState(0);
  const [fallback, setFallback] = useState(false);
  const elapsed = useRef(0);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    function configure() { setPaused(media.matches || !!connection?.saveData); }
    configure();
    media.addEventListener("change", configure);
    return () => media.removeEventListener("change", configure);
  }, []);

  useEffect(() => {
    const root = story.current!;
    const screen = canvas.current!;
    let field: ReturnType<typeof createSignalField> = null;
    let frame = 0, last = 0, progress = 0, drawn = -1, current = -1;
    let visible = false, slowFrames = 0, budget = 1900000;
    function showPosters() {
      root.removeAttribute("data-live");
      setFallback(true);
    }
    function draw(now: number) {
      frame = 0;
      if (!field || !visible || document.hidden) return;
      // Follow the scroll at display refresh rate. Idle motion needs fewer draws.
      if (drawn !== progress || now - last >= 1000 / 32) {
        // Reduce the drawing buffer on slow GPUs without changing the layout.
        slowFrames = last && now - last > 80 ? slowFrames + 1 : 0;
        if (slowFrames >= 5 && budget > 500000) {
          budget = Math.floor(budget / 2);
          slowFrames = 0;
          resize();
        }
        if (last) elapsed.current += Math.min(now - last, 100) / 1000;
        last = now;
        field.draw(progress, elapsed.current);
        drawn = progress;
        if (!root.dataset.live) root.dataset.live = "true";
      }
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function update() {
      const { top, bottom } = root.getBoundingClientRect();
      visible = bottom > 0 && top < window.innerHeight;
      if (!visible || document.hidden) last = 0;
      progress = Math.min(3, Math.max(0, -top / screen.clientHeight));
      const index = Math.round(progress);
      if (current !== index) {
        current = index;
        setScene(index);
      }
      if (field && visible && !document.hidden && !frame) frame = requestAnimationFrame(draw);
    }
    function resize() {
      const w = screen.clientWidth, h = screen.clientHeight;
      if (!w || !h) return;
      // Cap high-DPI work while retaining detail in the foreground sparks.
      const scale = Math.min(devicePixelRatio, 2, Math.sqrt(budget / (w*h)));
      try {
        field?.resize(Math.round(w*scale), Math.round(h*scale));
        drawn = -1;
      } catch {
        showPosters();
      }
      update();
    }
    if (!paused && !fallback) {
      try {
        field = createSignalField(screen);
        if (!field) showPosters();
      } catch {
        showPosters();
      }
    }
    const observer = new ResizeObserver(resize);
    observer.observe(screen);
    resize();
    screen.addEventListener("webglcontextlost", showPosters);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      screen.removeEventListener("webglcontextlost", showPosters);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("scroll", update);
      root.removeAttribute("data-live");
      field?.dispose();
    };
  }, [paused, fallback]);

  return (
    <div ref={story} className={styles.story} data-paused={paused}>
      <canvas className={styles.field} ref={canvas} aria-hidden="true" />
      <div className={styles.stage}>
        <div className={`container ${styles.controls}`}>
          <a href={"#" + (scenes[scene + 1] ?? "how-it-works")}>
            <ArrowDown size={16} />{scene === 3 ? "Walkthrough" : "Scroll to explore"}
          </a>
          <div>
            <span aria-hidden="true">0{scene + 1} <i /> 04</span>
            <button type="button" onClick={() => setPaused(value => !value)}
              aria-label={paused ? "Play animation" : "Pause animation"}>
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
          </div>
        </div>
      </div>

      <section id="signal" className={styles.signal} aria-labelledby="hero-title">
        <div className={styles.intro}>
          <p className={styles.badge}><AudioLines />Acoustic gesture recognition</p>
          <h1 id="hero-title">See sound. <br />Read <em>motion.</em></h1>
          <p className={styles.lead}>Upload a spectrogram and let a neural network identify the hand gesture behind the sound.</p>
          <div className={styles.actions}>
            <a href="/workspace">Open workspace <ArrowUpRight /></a>
            <a href="#how-it-works">How it works</a>
          </div>
        </div>
      </section>

      <section id="dataset" className={styles.dataset} aria-label="ISAC-Gesture dataset">
        <div className={styles.stat}>
          <p>ISAC-Gesture dataset</p>
          <strong>1,820</strong>
          <p>Each image records how sound frequencies change during a hand movement.</p>
        </div>
        <div className={styles.stat}>
          <p>Gesture classes</p>
          <strong>7</strong>
          <p>Each class contains 260 examples. The labels run from 0 to 6.</p>
        </div>
      </section>

      <section id="network" className={styles.network} aria-labelledby="network-title">
        <div className={`container ${styles.columns}`}>
          <div>
            <p className={styles.badge}><Layers />Inside the model</p>
            <h2 id="network-title">What does the network <em>see?</em></h2>
          </div>
          <div>
            <p className={styles.lead}>DOPPLR separates motion from the background. Three convolutional blocks pick out shapes in the signal, from tiny edges to the full gesture.</p>
            <div className={styles.actions}>
              <a href="/model#layers">Explore layers <ArrowUpRight /></a>
              <a href="/research">Read the study</a>
            </div>
          </div>
        </div>
      </section>

      <section id="prediction" className={styles.prediction} aria-labelledby="prediction-title">
        <div>
          <p className={styles.badge}><Orbit />Recorded example</p>
          <h2 id="prediction-title">Seven scores. One <em>gesture.</em></h2>
        </div>
        <div>
          <p className={styles.lead}>For this sample, class 0 led with 80.8% confidence. Follow the image from upload to prediction.</p>
          <div className={styles.actions}>
            <a href="#how-it-works">View walkthrough <ArrowDown /></a>
            <a href="#results">Test results</a>
          </div>
        </div>
      </section>
    </div>
  );
}
