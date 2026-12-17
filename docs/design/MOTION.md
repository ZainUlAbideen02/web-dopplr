# DOPPLR motion direction

Use [desktop](motion-landing.png) and [mobile](motion-mobile.png) as the landing references for Phase 2. These replace the older static wave direction. Keep [workspace](workspace.png) for Phase 4 and keep analysis screens still so users can read real data.

## How it works

The original artwork uses a moving ring of 44,800 points with 3,600 scattered particles. Its shape, color and timing come from particles.json. This is an offline render configuration, not a Lottie file. The ring illustrates motion, without representing a measured spectrogram. No Canva or third-party template assets are needed.

The visual references were [MintoraA](https://www.framer.com/marketplace/templates/mintoraa/) for an expressive particle hero, [Latent](https://www.framer.com/marketplace/templates/latent/) for a cinematic opening and [Unicorn Studio](https://www.unicorn.studio/) for particle and bloom effects. The composition and render are original.

## Phase 2 implementation

1. Copy particles.webp, particles-480.mp4 and particles-768.mp4 to frontend/public/motion/. Keep JSON and Python in docs. No Python, WebGL or JS particle renderer is required at runtime. Keep the landing page static and use one small client component for playback.
2. Reserve a square with the poster visible immediately. Position the art beside the headline on desktop and below the CTA on mobile. Keep it uncropped and away from the text. Blend the dark edges into #07121d with a radial CSS mask if needed. Keep navigation, text, CTA, three steps and controls in HTML. Hide the decorative video from assistive technology.
3. After hydration, attach a single muted, looping, playsInline MP4 when motion is allowed. Choose 480px on screens up to 768px wide and 768px otherwise. Do not preload both. With reduced motion or data saver enabled, serve just the poster by default. Handle preference changes, playback rejection and load errors gracefully.
4. Place a keyboard-accessible Pause animation / Play animation button at the lower right with visible focus and a 44px or larger target. Respect user pause across visibility changes. Pause offscreen and while the document is hidden. No audio, scroll hijacking or distracting background motion on forms.
5. Verify at 360, 390, 768 and 1440px. Inspect actual downloads, keyboard navigation, play/pause, reduced motion, fallback, layout stability and a full loop. Provide screenshots. Keep the existing security and API assignment in the same prompt.

## Optional regeneration

The videos are ready to use. To change the artwork, edit particles.json and run the command in render_particles.py from the repository root. The renderer uses a temporary master and creates both eight-second H.264 files and a WebP poster. Run with --poster for a quick still preview.
