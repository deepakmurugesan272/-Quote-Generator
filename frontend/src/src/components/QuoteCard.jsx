import { useState } from "react";

function getAuthorInitials(author) {
  if (!author) return "Q";
  const cleaned = author.replace(/\([^)]*\)/g, " ").trim();
  const words = cleaned.match(/[A-Za-zÀ-ÖØ-öø-ÿĀ-ž]+/g) || [];
  if (words.length === 0) return "Q";
  if (words.length === 1) return words[0][0].toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

export default function QuoteCard({
  quote,
  isLoading,
  error,
  onGenerate,
  onDismissError,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!quote?.quote_text) return;
    const formatted = `"${quote.quote_text}" — ${quote.author}`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = formatted;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <section className="folio-stage" aria-label="Featured Quote">
      {error && (
        <div className="error-alert" role="alert">
          <div className="error-alert-text">
            <strong>Notice:</strong> {error}
          </div>
          <button
            type="button"
            className="error-close"
            onClick={onDismissError}
            aria-label="Dismiss error message"
          >
            &times;
          </button>
        </div>
      )}

      <article
        className={`folio-card ${isLoading ? "folio-card-loading" : ""}`}
      >
        <span className="corner corner-tl" aria-hidden="true" />
        <span className="corner corner-tr" aria-hidden="true" />
        <span className="corner corner-bl" aria-hidden="true" />
        <span className="corner corner-br" aria-hidden="true" />

        <div className="folio-watermark" aria-hidden="true">
          &ldquo;
        </div>

        <div className="folio-topbar">
          <span className="folio-label">Featured Excerpt</span>
          {quote?.id && (
            <span className="folio-id">ARCHIVE #{String(quote.id).padStart(2, "0")}</span>
          )}
        </div>

        {isLoading && !quote ? (
          <div className="quote-skeleton">
            <div className="spinner" aria-hidden="true" />
            <p>Drawing a fresh quote from the press...</p>
          </div>
        ) : quote ? (
          <div key={quote.id || quote.quote_text} className="quote-content">
            <blockquote className="folio-quote">{quote.quote_text}</blockquote>

            <div className="folio-author-row">
              <div className="author-seal" aria-hidden="true">
                {getAuthorInitials(quote.author)}
              </div>
              <div className="author-details">
                <cite className="folio-author">{quote.author}</cite>
                <span className="author-meta">
                  {quote.saved === false
                    ? "Already preserved in your SQLite archive"
                    : "Saved uniquely to SQLite archive"}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="quote-empty">
            <p>
              Select <strong>Generate New Quote</strong> to imprint your first
              inspirational passage.
            </p>
          </div>
        )}

        <div className="folio-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={onGenerate}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="btn-spinner" aria-hidden="true" />
                <span>Generating...</span>
              </>
            ) : (
              <span>Generate New Quote</span>
            )}
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleCopy}
            disabled={!quote || isLoading}
          >
            {copied ? "Copied to Clipboard" : "Copy Quote"}
          </button>
        </div>
      </article>
    </section>
  );
}
