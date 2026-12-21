"use cache";

import { cacheLife } from "next/cache";
import { SourceNote, Study, StudyLink } from "@/components/study";
import { ClassExplorer } from "@/components/study-explorers";
import styles from "@/components/study.module.css";

export const metadata = {
  title: "Gesture research | DOPPLR",
  description: "Explore the seven ISAC-Gesture classes, the grouped evaluation protocol and the limits of DOPPLR’s test results.",
};

export default async function ResearchPage() {
  cacheLife("hours");
  return (
    <Study topic="research"
      intro="Can a neural network tell seven hand gestures apart using only images of sound? We tested that question with the ISAC-Gesture dataset."
      stats={[["Spectrograms", "1,820"], ["Images per class", "260"], ["Test images", "364"], ["Test accuracy", "96.43%"]]}>
      <section className={styles.section} id="classes">
        <p className={styles.label}>01 / ISAC-Gesture</p>
        <h2>Seven ways to <span>move.</span></h2>
        <p>Choose a class to see its average pattern. Each image combines the absolute red–blue contrast after background removal across all 260 examples in that class. The same scale applies to all seven images.</p>
        <ClassExplorer />
        <p>We use the dataset’s numeric labels because the physical gesture names are unverified. These averages help us compare classes visually. The network receives individual images.</p>
        <details>
          <summary>How do the demo actions relate to the classes?</summary>
          <p>We chose a simple action for each class to illustrate how an app could use the prediction. The model scores the numbered classes. Its accuracy measures how often it matches the dataset labels.</p>
          <p>The original PreGesNet paper describes eight hand gestures, including a combined pushing-and-pulling gesture. Our pinned dataset contains seven numeric folders (0–6), and its README does not map those folders to the paper’s gesture names. Assigning the names by list order would be an assumption.</p>
          <p>The added pattern names describe what is visible in each class-average image: the order of upper/lower regions, band width and concentration. They are not physical gesture labels. A spectrogram records frequency content over time, not a unique picture of a hand trajectory. Different motions and recording geometries can produce similar patterns, so appearance alone cannot establish the missing class mapping.</p>
          <p><a href="https://yongpanzou.github.io/documents/PreGesNetTMC.pdf#page=14" target="_blank" rel="noreferrer">Original paper: Section VII and Figure 24</a> · <a href="https://github.com/ISAC-GROUP/ISAC-Gesture/tree/c55df38586e887ba409e1fa24868566710bce938" target="_blank" rel="noreferrer">Pinned dataset source</a></p>
        </details>
        <SourceNote />
      </section>

      <section className={`${styles.section} ${styles.columns}`} id="method">
        <div>
          <p className={styles.label}>02 / Study design</p>
          <h2>Keeping trials <span>together.</span></h2>
          <p>All 1,820 PNG files opened successfully, and no two images had identical pixel data. We then grouped each participant’s images by repetition, giving us 260 groups.</p>
          <p>Using seed 335, we assigned each group to one partition. No group crossed a boundary. All seven classes appeared in every partition.</p>
        </div>
        <div className={styles.split}>
          <h3>Dataset split <span>1,820 images</span></h3>
          <div className={styles.strip} aria-hidden="true"><i /><i /><i /></div>
          <dl>
            <div><dt>Training · 65%</dt><dd>1,183</dd></div>
            <div><dt>Validation · 15%</dt><dd>273</dd></div>
            <div><dt>Testing · 20%</dt><dd>364</dd></div>
          </dl>
          <p>Counts show the initial allocation. A brightness check applies only to training images. Validation guided model selection, and the test set measured the selected model’s performance.</p>
        </div>
      </section>

      <section className={`${styles.section} ${styles.columns}`} id="findings">
        <div>
          <p className={styles.label}>03 / Findings</p>
          <h2>Where did it <span>struggle?</span></h2>
          <p>The custom CNN classified 351 of 364 held-out images correctly. Seven of the 13 mistakes came from one pair of classes.</p>
          <p>Of the 52 class 3 examples, the network labeled 45 correctly and assigned the other seven to class 2. Compare the bright bands above the center line in both class averages.</p>
          <StudyLink href="/metrics">Open detailed metrics</StudyLink>
        </div>
        <figure className={styles.pair}>
          {[3, 2].map(id => (
            <div key={id}>
              <span>Class {id}</span>
              <div className={styles.average} role="img" aria-label={`Class ${id} mean contrast`}
                style={{backgroundImage: `url(/study/class-${id}.png)`}} />
            </div>
          ))}
          <figcaption>Class averages show similar shapes. They cannot explain why the model misclassified a particular image.</figcaption>
        </figure>
      </section>

      <section className={`${styles.section} ${styles.columns}`}>
        <div>
          <p className={styles.label}>04 / Limitations</p>
          <h2>What remains <span>open?</span></h2>
          <StudyLink href="/model">Explore the network</StudyLink>
        </div>
        <div className={styles.notes}>
          <h3>New participants</h3>
          <p>The test images came from people also represented in training. A stronger follow-up would reserve entire participants for testing.</p>
          <h3>Different recording conditions</h3>
          <p>The study used saved spectrograms. We still need to test new devices, rooms and background noise. DOPPLR does not capture live audio or measure physical velocity.</p>
          <h3>Reproducibility</h3>
          <p>We pinned the dataset to revision c55df385 and recorded the split seed, preprocessing steps and model version. The results here describe the custom_cnn-1.0 study.</p>
          <StudyLink href="https://github.com/ZainUlAbideen02/web-dopplr/tree/main/backend/app/pipeline">Read the pipeline code</StudyLink>
        </div>
      </section>
    </Study>
  );
}
