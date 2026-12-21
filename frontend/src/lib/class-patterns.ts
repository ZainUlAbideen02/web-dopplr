// Descriptions of the displayed class-average contrast images, not physical
// hand-gesture names or measurements of each individual uploaded image.
export const CLASS_PATTERNS = [
  "Upper then lower lobes",
  "Lower-band streak",
  "Shallow upper arch",
  "Broad upper band",
  "Lower then upper lobes",
  "Diffuse multi-patch pattern",
  "Upper streak then lower patch",
] as const;

export function classLabel(classId: number): string {
  const pattern = CLASS_PATTERNS[classId];
  return pattern ? `Class ${classId} · ${pattern}` : `Class ${classId}`;
}

export const CLASS_PATTERN_NOTE = "Pattern names describe the class-average spectrograms. Physical hand-movement names are not verified; confidence refers to the dataset class.";
