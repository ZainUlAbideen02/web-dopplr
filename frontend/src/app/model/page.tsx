import { SourceNote, Study, StudyLink } from "@/components/study";
import { LayerExplorer } from "@/components/study-explorers";
import styles from "@/components/study.module.css";

export const metadata = {
  title: "Model documentation | DOPPLR",
  description: "Trace one acoustic spectrogram through DOPPLR’s convolutional network and inspect the seven class scores.",
};

// Recorded softmax output from the same class 0 sample as the homepage walkthrough.
const scores = [80.7822, 0.6937, 1.3136, 0.3795, 0.9453, 0.6936, 15.1921];

export default function ModelPage() {
  return (
    <Study topic="model"
      intro="Follow a single spectrogram through DOPPLR’s convolutional neural network, from the first pixels to a gesture prediction."
      stats={[["Input size", "112 × 112"], ["Feature maps", "2"], ["CNN blocks", "3"], ["Gesture classes", "7"]]}>
      <section className={styles.section} id="layers">
        <p className={styles.label}>01 / Layer explorer</p>
        <h2>What the network <span>sees.</span></h2>
        <p>Choose a stage to follow the same recorded image. Each block view averages the strength of its channels. Brightness is scaled separately for each block so you can see the pattern at each resolution.</p>
        <LayerExplorer />
        <SourceNote />
      </section>

      <section className={`${styles.section} ${styles.columns}`} id="scores">
        <div>
          <p className={styles.label}>02 / Recorded prediction</p>
          <h2>Seven scores.<br />One <span>prediction.</span></h2>
          <p>The classifier assigns a score to each class. Softmax converts those scores into probabilities that add up to 100% before rounding.</p>
          <p>For this image, class 0 leads with 80.8%. Class 6 comes second at 15.2%. The numbers identify dataset folders because the physical gesture names are unverified.</p>
          <p>The 80.8% describes this single prediction. Across 364 test images, the model predicted the correct class 351 times.</p>
          <StudyLink href="/research#findings">See the test results</StudyLink>
        </div>
        <figure className={styles.scores}>
          <figcaption>Class probabilities <span>custom_cnn-1.0</span></figcaption>
          {scores.map((score, i) => (
            <div key={i}>
              Class {i}
              <div className={styles.track}><i style={{width: score + "%"}} /></div>
              <span>{score.toFixed(1)}%</span>
            </div>
          ))}
        </figure>
      </section>

      <section className={`${styles.section} ${styles.columns}`}>
        <div>
          <p className={styles.label}>03 / Technical notes</p>
          <h2>Under the <span>hood.</span></h2>
          <p>We compared a custom CNN with EfficientNet-B0 on the same two input channels. We selected the custom CNN using validation macro F1, a measure that gives each class equal weight.</p>
          <StudyLink href="/workspace">Analyze your own image</StudyLink>
        </div>
        <div className={styles.notes}>
          <details open>
            <summary>How is the background removed?</summary>
            <p>We calculate contrast as R − B and brightness as 0.299R + 0.587G + 0.114B. After smoothing, we subtract each row’s median. For each column, we estimate the remaining background from the top and bottom 20 rows, subtract that median and multiply the result by four.</p>
          </details>
          <details>
            <summary>What happens inside each block?</summary>
            <p>Each block applies two 3 × 3 convolutions. Batch normalization and a SiLU activation follow each convolution. A 2 × 2 max pool then reduces the spatial resolution. The three blocks produce 24, 48 and 80 channels respectively.</p>
          </details>
          <details>
            <summary>How do the maps become scores?</summary>
            <p>Adaptive average pooling reduces each of the 80 maps to 7 × 5 cells. The classifier flattens those 2,800 values, passes them through 112 hidden units and returns seven scores. During training, dropout randomly switches off 25% of the hidden activations on average.</p>
          </details>
          <details>
            <summary>How did we train the model?</summary>
            <p>We gathered 1,820 images and grouped repetitions before splitting the data with seed 335. During training, small shifts and changes in intensity gave the CNN variations of each pattern. We saved the weights with the best validation macro F1 and measured accuracy on 364 held-out images.</p>
          </details>
          <details>
            <summary>What runs when I upload a file?</summary>
            <p>FastAPI validates the saved image and prepares the RGB tensor. The exported TorchScript model computes the features and scores on the server. The workspace displays the predicted class, confidence and model version.</p>
          </details>
        </div>
      </section>
    </Study>
  );
}
