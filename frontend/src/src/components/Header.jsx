export default function Header({ totalSaved, apiHealthy }) {
  const todayLabel = new Date().toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <header className="masthead">
      <div className="masthead-inner">
        <div className="masthead-brand">
          <div className="brand-crest" aria-hidden="true">
            <span>Q</span>
          </div>
          <div>
            <span className="brand-title">Quote Generator</span>
            <span className="brand-edition">
              Literary Folio &bull; {todayLabel}
            </span>
          </div>
        </div>

        <div className="masthead-meta">
          <span
            className={`status-badge ${
              apiHealthy ? "status-badge-ok" : "status-badge-warn"
            }`}
          >
            <span className="status-dot" aria-hidden="true" />
            {apiHealthy ? "SQLite Synced" : "Connecting"}
          </span>
          <span className="archive-count">
            {totalSaved} {totalSaved === 1 ? "Quote" : "Quotes"} Archived
          </span>
        </div>
      </div>
    </header>
  );
}
