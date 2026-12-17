# Model and research visuals

## Measured figures

The class and layer figures use [ISAC-GROUP's ISAC-Gesture data](https://github.com/ISAC-GROUP/ISAC-Gesture/tree/c55df38586e887ba409e1fa24868566710bce938/gestures) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The public pages include this attribution.

From `backend`, run `uv run python scripts/render_study.py` with the pinned dataset and the verified custom_cnn-1.0 artifact installed. This regenerates ten PNGs in `frontend/public/study` on the CPU. It checks the example logits against the exported model and prints the probabilities for comparison with `frontend/src/app/model/page.tsx`. The static pages require no dataset or model at runtime.

- `block-1.png` through `block-3.png` show the mean absolute activation across channels after each max pool for the example in the homepage walkthrough. Each layer uses its own range between the 5th and 99.8th percentiles. Compare shapes across layers. Brightness is relative within each layer.
- `class-0.png` through `class-6.png` show the average absolute background-corrected red–blue contrast across the 260 images in each class. All seven share a single range between the 5th and 99.8th percentiles. These descriptive averages include all partitions and play no role in training or evaluation.

## Decorative artwork

The built-in OpenAI image generator created two conceptual illustrations. They were compressed to WebP with Sharp. The illustrations are independent of the measured plots and all training data.

### [Model artwork](../../frontend/public/study/model.webp)

> Original high-end editorial scientific 3D art for an acoustic neural network. Horizontal 5:4. On perfectly pure solid black, isolated floating exploded stack of FOUR large horizontal, wafer thin, transparent square glass plates in an isometric three-quarter perspective, corners facing viewer, spaced vertically like a beautifully crafted exploded diagram. The uppermost plate carries a spectacular luminous three-dimensional spectrogram of sound rising like a complex undulating mountain waveform, formed from thousands of fine dotted electric teal lines and tiny warm ivory highlights. Each lower sheet contains a different delicate grid of bright activation points and wave contours, connected by a sparse few fine vertical dotted light threads. Tiny teal data particles scatter into space. Exquisitely crisp glinting glass rims, dark interior, vivid luminous details, pointillist engineering aesthetic, elegant precision. Dramatic high contrast, minimalist black void. Object fully visible, centered, fills 86% of frame, safe black margin on all sides. Palette only pure black, electric teal #00AEBB, small warm ivory highlights. NO lettering, text, logos, numbers, labels, HUD, annotations, floor, background gradient, chips, hardware or people.

### [Research artwork](../../frontend/public/study/research.webp)

> Create premium cinematic digital science artwork for a sound research website. A single striking floating 3D acoustic landscape sculpted entirely from densely sampled, flowing dotted contour lines of electric teal light and warm ivory highlights, on perfectly pure solid black. Wide landscape 3:2 ratio. A dramatic sweeping abstract wave with multiple detailed mountainlike peaks, a high asymmetric central crest, smaller overlapping crests and troughs. Beautiful luminous filament and point-cloud precision like a high resolution frequency surface spectrogram, a low oblique view looking across it, rippling filigree moiré details. Sparse isolated particles lifting up above the brightest peaks, dispersing and fading on the edges. Large, immersive and high contrast, breathtaking and restrained. Composition fills the image from left edge to right edge with black breathing room above and below. Only black, saturated electric teal #00AEBB and a few warm ivory glints. NO blue, green, literal ocean, land, sky, stars, labels, charts, instruments, axes, text, numbers, typography or border.
