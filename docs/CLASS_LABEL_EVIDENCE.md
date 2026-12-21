# Class-label evidence

The frontend also defines a demonstration mapping in `DEMO_ACTIONS`. Classes 0–6 map in order to Push, Pull, Move left, Move right, Move up, Move down and Circle. These choices illustrate how a client could use a prediction. They provide no evidence about the hand motion in the source recording.

The trained model uses the seven folders `gestures/0` through `gestures/6` at dataset revision `c55df38586e887ba409e1fa24868566710bce938`. These IDs remain the authoritative labels for inference, evaluation and exports.

## What the source establishes

- [Dataset README and tree](https://github.com/ISAC-GROUP/ISAC-Gesture/tree/c55df38586e887ba409e1fa24868566710bce938): numeric gesture folders, no explicit folder-to-physical-movement mapping. The README describes eight self-defined gestures although this tree has seven folders.
- [PreGesNet paper, Section VII and Figure 24, PDF page 14](https://yongpanzou.github.io/documents/PreGesNetTMC.pdf#page=14): eight gesture categories G1–G8, including pushing-and-pulling as a combined gesture, sweeping, sliding, clapping and four drawn shapes. The paper does not establish which of our seven numeric folders corresponds to each category.
- No label mapping was found in the repository metadata files or public issue listing during this review. An absence in the checked sources is not proof that no mapping exists elsewhere.

The paper's list must not be assigned to our folders by index. Spectrogram appearance alone cannot uniquely recover a physical trajectory: recording geometry and the radial component of motion affect the signal. Author-confirmed folder definitions or labelled recordings tied to those folders are needed before claiming physical gesture names.

## Descriptions supported by the displayed averages

These names describe the existing average contrast images in `frontend/public/study/class-0.png` through `class-6.png`, visually reviewed with the longer explanations already in the research gallery. They are not new measurements of each uploaded image and are not hand-movement names. Left-to-right refers to the displayed time direction; upper/lower refer to image regions relative to the central band.

| Class | Displayed pattern | Visible basis |
| --- | --- | --- |
| 0 | Upper then lower lobes | An upper bright region precedes a lower bright region |
| 1 | Lower-band streak | Contrast is concentrated below the central band |
| 2 | Shallow upper arch | A narrow upper feature rises and falls toward the central band |
| 3 | Broad upper band | Upper contrast is wider and more diffuse than class 2 |
| 4 | Lower then upper lobes | A lower bright region precedes an upper region |
| 5 | Diffuse multi-patch pattern | Several less distinct patches appear across both sides |
| 6 | Upper streak then lower patch | A narrow upper feature precedes a broader lower patch |

The shared frontend definitions are in `frontend/src/lib/class-patterns.ts`. Confidence remains confidence in the original dataset class. Numeric labels in the model, database and CSV are unchanged.
