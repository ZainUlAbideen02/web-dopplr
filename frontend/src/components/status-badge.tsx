export function StatusBadge({ label }: { label: string }) {
  return (
    <span className="status">
      <span className="status-dot" aria-hidden="true" />
      {label}
    </span>
  );
}
