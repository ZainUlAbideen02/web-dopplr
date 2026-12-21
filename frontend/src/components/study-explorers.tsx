"use client";

import Image from "next/image";
import { useState } from "react";
import { CLASS_PATTERNS, DEMO_ACTIONS } from "@/lib/class-patterns";
import { ArrowRight } from "lucide-react";
import styles from "./study.module.css";

const stages = [
  {
    name: "Spectrogram", size: "112 × 112 · RGB", image: "/motion/flow-0.webp",
    detail: "Time runs left to right and frequency increases upward. In this example the bright trace starts above the middle band and ends below it. The server resizes the image to 112 × 112 pixels and scales each color value to the range 0 to 1.",
  },
  {
    name: "Feature maps", size: "112 × 112 · 2 channels", image: "/motion/flow-1.webp",
    detail: "One map captures red minus blue contrast. The other tracks brightness. A 3 × 3 average smooths each map. Subtracting the row and column backgrounds makes changes in the signal easier to see.",
  },
  {
    name: "Block 1", size: "56 × 56 · 24 channels", image: "/study/block-1.png",
    detail: "The first 24 filters respond to small patches of the image. After two convolutions, max pooling keeps the strongest response in each 2 × 2 patch. The bright regions still follow the original trace.",
  },
  {
    name: "Block 2", size: "28 × 28 · 48 channels", image: "/study/block-2.png",
    detail: "The next block combines nearby responses into larger patterns. Pooling halves the width and height again, while the number of channels doubles to 48.",
  },
  {
    name: "Block 3", size: "14 × 14 · 80 channels", image: "/study/block-3.png",
    detail: "The final block produces 80 small maps. Each position now responds to a wider region of the spectrogram. The classifier uses all 80 maps to score the seven classes.",
  },
];

export function LayerExplorer() {
  const [index, setIndex] = useState(0);
  const step = stages[index];
  return (
    <div className={styles.explorer}>
      <div className={styles.steps} role="group" aria-label="Network stages">
        {stages.map(({ name }, i) => (
          <button type="button" key={name} aria-pressed={index === i} onClick={() => setIndex(i)}>
            <span>0{i + 1}</span>{name}<ArrowRight size={20} aria-hidden="true" />
          </button>
        ))}
      </div>
      <figure aria-live="polite">
        <div className={styles.frame}>
          <Image key={step.image} className={index < 2 ? styles.input : styles.activation}
            src={step.image} alt={step.name + (index < 2 ? " from the recorded example" : " mean absolute activation")}
            width={index < 2 ? 960 : 336} height={index < 2 ? 600 : 336} unoptimized />
        </div>
        <figcaption>
          <h3>{step.name} <span>{step.size}</span></h3>
          <p>{step.detail}</p>
        </figcaption>
      </figure>
    </div>
  );
}

const patterns = [
  "A bright region above the center line comes first, followed by a second region below it.",
  "Most of the contrast sits below the center line, with a bright horizontal streak near the middle.",
  "A shallow arch rises above the center line and falls back toward it.",
  "A broad band spreads above the center line. Compare its shape with the narrower arch in class 2.",
  "The lower region comes first and the upper region follows. Compare that order with class 0.",
  "Several diffuse patches sit on both sides of the center line. The peaks are less distinct than in class 0.",
  "A narrow upper streak leads into a wider patch below the center line.",
];

export function ClassExplorer() {
  const [index, setIndex] = useState(0);
  return (
    <div className={styles.gallery}>
      <figure aria-live="polite">
        <div className={styles.plot}>
          <Image key={index} src={`/study/class-${index}.png`} width={360} height={360}
            alt={`Average contrast for class ${index}`} unoptimized />
          <span>Frequency →</span><span>Time →</span>
        </div>
        <figcaption>
          <h3>Class {index}</h3>
          <p>Assigned demo action · <strong>{DEMO_ACTIONS[index]}</strong></p>
          <p><strong>Spectrogram pattern: {CLASS_PATTERNS[index]}</strong></p>
          <p>{patterns[index]}</p>
          <p className={styles.scale}>Lower contrast <i /> Higher contrast</p>
        </figcaption>
      </figure>
      <div className={styles.thumbs} role="group" aria-label="Gesture classes">
        {patterns.map((pattern, i) => (
          <button key={pattern} type="button" aria-pressed={i === index} onClick={() => setIndex(i)} aria-label={`Class ${i}`}>
            <Image src={`/study/class-${i}.png`} alt="" width={112} height={112} unoptimized />
            <span>{i}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
