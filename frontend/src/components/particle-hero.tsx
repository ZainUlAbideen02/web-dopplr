"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function ParticleHero() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [source, setSource] = useState("");
  const manualPause = useRef(false);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean };
    }).connection;
    const narrow = window.matchMedia("(max-width: 768px)");

    const configure = () => {
      const shouldRestrict = motionQuery.matches || Boolean(connection?.saveData);
      if (shouldRestrict) {
        manualPause.current = false;
        setPaused(true);
        setSource("");
        videoRef.current?.pause();
        return;
      }
      if (!manualPause.current) setPaused(false);
      setSource(narrow.matches ? "/motion/particles-480.mp4" : "/motion/particles-768.mp4");
    };

    configure();
    motionQuery.addEventListener("change", configure);
    narrow.addEventListener("change", configure);
    return () => {
      motionQuery.removeEventListener("change", configure);
      narrow.removeEventListener("change", configure);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !source) return;
    const existing = video.querySelector("source");
    if (!existing || existing.getAttribute("src") !== source) {
      existing?.remove();
      const track = document.createElement("source");
      track.src = source;
      track.type = "video/mp4";
      video.appendChild(track);
      video.load();
    }

    const play = async () => {
      if (paused || document.hidden) return;
      try {
        await video.play();
      } catch {
        setFallback(true);
      }
    };
    void play();
  }, [source, paused]);

  useEffect(() => {
    const video = videoRef.current;
    const frame = frameRef.current;
    if (!video || !frame) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !paused) {
        void video.play().catch(() => setFallback(true));
      } else {
        video.pause();
      }
    });
    observer.observe(frame);

    const visibility = () => {
      if (document.hidden) video.pause();
      else if (!paused) void video.play().catch(() => setFallback(true));
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [paused]);

  const togglePlayback = async () => {
    const video = videoRef.current;
    if (!source) {
      manualPause.current = false;
      setPaused(false);
      setSource(
        window.matchMedia("(max-width: 768px)").matches
          ? "/motion/particles-480.mp4"
          : "/motion/particles-768.mp4",
      );
      return;
    }
    if (!video) return;
    if (paused) {
      manualPause.current = false;
      setPaused(false);
      try {
        await video.play();
      } catch {
        setFallback(true);
      }
    } else {
      manualPause.current = true;
      setPaused(true);
      video.pause();
    }
  };

  return (
    <div className="particle-frame" ref={frameRef}>
      <video
        ref={videoRef}
        className="particle-video"
        poster="/motion/particles.webp"
        muted
        loop
        playsInline
        aria-hidden="true"
        tabIndex={-1}
        onError={() => setFallback(true)}
      />
      {fallback && <div className="particle-fallback" aria-hidden="true" />}
      <button
        className="motion-control"
        type="button"
        onClick={() => void togglePlayback()}
        aria-label={paused ? "Play animation" : "Pause animation"}
        aria-pressed={paused}
      >
        {paused ? <Play size={18} /> : <Pause size={18} />}
      </button>
    </div>
  );
}
