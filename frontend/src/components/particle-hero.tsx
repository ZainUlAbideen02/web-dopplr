"use client";

import Image from "next/image";
import { ArrowDown, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import styles from "@/app/home.module.css";

// Decorative waveform, independent of any uploaded signal.
const wave = Array.from({ length: 280 }, (_, i) => {
  const envelope = Math.sin(i * .053) ** 4 * Math.cos(i * .017) ** 2;
  const height = 1 + (4 + 18 * envelope) * Math.sin(i * 2.73) ** 2;
  return `M${i * 4} ${(24 - height).toFixed(1)}v${(2 * height).toFixed(1)}`;
}).join("");

export function ParticleHero() {
  const [sound, setSound] = useState(false);
  const [paused, setPaused] = useState(true);
  const [failed, setFailed] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const configure = () => setPaused(motion.matches || !!connection?.saveData);
    configure();
    motion.addEventListener("change", configure);
    return () => motion.removeEventListener("change", configure);
  }, []);

  useEffect(() => {
    const player = video.current;
    if (!player || !frame.current || !sound || paused) {
      player?.pause();
      return;
    }
    let visible = false;
    const sync = () => {
      if (visible && !document.hidden) {
        void player.play().catch(error => {
          if (error.name !== "AbortError") setFailed(true);
        });
      } else player.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(frame.current);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      player.pause();
    };
  }, [paused, sound]);

  return (
    <>
      <div className={styles.visual} ref={frame} data-paused={paused} aria-hidden="true">
        {sound ? (
          <div className={styles.field}>
            {failed ? <Image src="/motion/particles.webp" alt="" fill unoptimized /> : (
              <video ref={video} poster="/motion/particles.webp" muted loop playsInline
                preload="none" onError={event => {
                  // Chromium can skip the mobile source by emitting a source-level error.
                  if (event.target === event.currentTarget) setFailed(true);
                }}>
                <source media="(max-width: 768px)" src="/motion/particles-480.mp4" type="video/mp4" />
                <source src="/motion/particles-768.mp4" type="video/mp4" onError={() => setFailed(true)} />
              </video>
            )}
          </div>
        ) : (
          <div className={styles.hand}>
            <Image src="/motion/gesture.webp" width={1402} height={1122} alt="" unoptimized priority />
            <i /><i />
          </div>
        )}
      </div>
      <div className={styles.transport} data-paused={paused}>
        <a href="#how-it-works"><ArrowDown size={16} /> Scroll to explore</a>
        <div className={styles.wave} aria-hidden="true">
          <svg viewBox="0 0 1120 48" preserveAspectRatio="none"><path d={wave} stroke="currentColor" strokeWidth="2" /></svg>
        </div>
        <button type="button" onClick={() => setPaused(value => !value)}
          aria-label={paused ? "Play animation" : "Pause animation"}>
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
        <span aria-live="polite">{sound ? "02" : "01"} <span>/ 02</span></span>
        <button type="button" onClick={() => setSound(value => !value)}
          aria-label={sound ? "Show gesture animation" : "Show sound animation"}>
          <ArrowRight size={18} />
        </button>
      </div>
    </>
  );
}
