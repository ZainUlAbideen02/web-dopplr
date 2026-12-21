// Application actions in model output order. These are presentation choices.
export const DEMO_ACTIONS = [
  "Push", "Pull", "Move left", "Move right", "Move up", "Move down", "Circle",
] as const;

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
  const action = DEMO_ACTIONS[classId];
  return action ? `Class ${classId} · ${action} (demo)` : `Class ${classId}`;
}
