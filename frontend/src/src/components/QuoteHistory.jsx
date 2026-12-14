function formatTimestamp(rawTimestamp) {
  if (!rawTimestamp) return "";
  const isoCandidate = rawTimestamp.includes("T")
    ? rawTimestamp
    : rawTimestamp.replace(" ", "T") + "Z";
  const date = new Date(isoCandidate);
  if (Number.isNaN(date.getTime())) {
    return rawTimestamp;
  }
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function QuoteHistory({
  quotes,
  totalSaved,
  loadingHistory,
  activeQuoteText,
  onSelectQuote,
}) {
  return (
    <aside className="ledger-panel" aria-label="Quote History">
      <div className="ledger-header">
        <div>
          <span className="ledger-kicker">Archive Ledger</span>
          <h2>Recent Quote History</h2>
        </div>
        <span className="ledger-count">
          Latest {quotes.length} / {totalSaved}
        </span>
      </div>

      <p className="ledger-subtitle">
        Newest unique passages appear at the top. Click any entry to feature it.
      </p>

      {loadingHistory ? (
        <div className="ledger-empty">Opening saved archive...</div>
      ) : quotes.length === 0 ? (
        <div className="ledger-empty">
          Your ledger is empty. Generate a quote to record your first entry.
        </div>
      ) : (
        <ol className="ledger-timeline">
          {quotes.map((item, idx) => {
            const isCurrent = activeQuoteText === item.quote_text;
            return (
              <li
                key={item.id}
                className={`ledger-item ${
                  isCurrent ? "ledger-item-active" : ""
                }`}
              >
                <span className="ledger-pin" aria-hidden="true">
                  {String(idx + 1).padStart(2, "0")}
                </span>

                <article
                  className="ledger-card"
                  onClick={() => onSelectQuote(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectQuote(item);
                    }
                  }}
                  title="Feature this quote in the main folio"
                >
                  <div className="ledger-card-top">
                    <span className="ledger-author">{item.author}</span>
                    <div className="ledger-badges">
                      {isCurrent && (
                        <span className="featured-chip">Featured</span>
                      )}
                      <time className="ledger-time" dateTime={item.fetched_at}>
                        {formatTimestamp(item.fetched_at)}
                      </time>
                    </div>
                  </div>
                  <p className="ledger-quote">&ldquo;{item.quote_text}&rdquo;</p>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </aside>
  );
}
