export function SpectrogramVisual() {
  return (
    <div className="spectrogram-card" role="img" aria-label="Stylized acoustic spectrogram visualization">
      <div className="spectrogram-grid" />
      <span className="card-label">SPECTROGRAM / 112 × 112</span>
      <svg className="spectrogram-wave" viewBox="0 0 500 270" aria-hidden="true">
        <path className="wave-line violet" d="M20 168 C85 168,92 154,125 142 S190 72,232 116 S302 185,340 130 S420 62,480 98" />
        <path className="wave-line" d="M18 188 C68 188,82 177,118 160 S185 121,220 139 S280 158,316 112 S397 48,482 74" />
        <path className="wave-line violet" d="M20 204 C72 198,110 188,152 180 S230 168,270 150 S350 126,410 112 S456 92,484 88" />
      </svg>
      <div className="card-result">
        <small>Analysis ready</small>
        <strong>Phase 1</strong>
      </div>
    </div>
  );
}
