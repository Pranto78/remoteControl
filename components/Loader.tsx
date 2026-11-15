/** Custom loader: orbiting ring + label. `inline` = small version for use inside fields. */
export default function Loader({ label = "Loading", inline = false }: { label?: string; inline?: boolean }) {
  if (inline) {
    return (
      <span className="loader-inline" role="status">
        <span className="loader-ring loader-ring-sm" aria-hidden />
        {label}
      </span>
    );
  }
  return (
    <div className="loader" role="status" aria-live="polite">
      <div className="loader-orbit" aria-hidden>
        <span className="loader-ring" />
        <span className="loader-core" />
        <span className="loader-dot" />
      </div>
      <span className="loader-label">{label}</span>
    </div>
  );
}
