import { useCallback, useEffect, useState } from "react";
import Header from "./components/Header.jsx";
import QuoteCard from "./components/QuoteCard.jsx";
import QuoteHistory from "./components/QuoteHistory.jsx";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

export default function App() {
  const [currentQuote, setCurrentQuote] = useState(null);
  const [history, setHistory] = useState([]);
  const [totalSaved, setTotalSaved] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [apiHealthy, setApiHealthy] = useState(false);
  const [error, setError] = useState("");

  const fetchHistory = useCallback(async () => {
    const res = await fetch(`${API_BASE}/api/quotes/history`);
    if (!res.ok) {
      throw new Error(`Failed to load quote history (HTTP ${res.status})`);
    }
    const data = await res.json();
    setHistory(data.quotes || []);
    setTotalSaved(data.total_saved ?? (data.quotes ? data.quotes.length : 0));
    return data.quotes || [];
  }, []);

  const checkHealth = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/health`);
      setApiHealthy(res.ok);
    } catch {
      setApiHealthy(false);
    }
  }, []);

  const generateNewQuote = useCallback(async () => {
    setIsGenerating(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/quote/random`);
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          payload.error || `Unable to fetch a new quote (HTTP ${res.status}).`
        );
      }

      setCurrentQuote(payload);
      setApiHealthy(true);
      await fetchHistory();
    } catch (err) {
      setError(
        err.message ||
          "Unable to reach the quote server. Saved history remains available."
      );
    } finally {
      setIsGenerating(false);
    }
  }, [fetchHistory]);

  useEffect(() => {
    let mounted = true;
    async function initialize() {
      await checkHealth();
      try {
        const savedQuotes = await fetchHistory();
        if (mounted && savedQuotes.length > 0) {
          setCurrentQuote((prev) => prev || savedQuotes[0]);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err.message || "Could not connect to the backend history service."
          );
        }
      } finally {
        if (mounted) {
          setLoadingHistory(false);
        }
      }

      if (mounted) {
        await generateNewQuote();
      }
    }

    initialize();
    return () => {
      mounted = false;
    };
  }, [checkHealth, fetchHistory, generateNewQuote]);

  return (
    <div className="broadsheet-shell">
      <Header totalSaved={totalSaved} apiHealthy={apiHealthy} />

      <main className="broadsheet-main">
        <div className="broadsheet-grid">
          <div className="stage-column">
            <section className="hero-editorial">
              <div className="hero-rule-row">
                <span className="hero-kicker">Daily Literary Dispatch</span>
                <span className="hero-line" aria-hidden="true" />
              </div>
              <h1>Words That Inspire Your Day</h1>
              <p className="hero-lead">
                Each passage is fetched fresh through Flask and permanently
                cataloged in SQLite &mdash; never duplicated, always ready to
                revisit.
              </p>
            </section>

            <QuoteCard
              quote={currentQuote}
              isLoading={isGenerating}
              error={error}
              onGenerate={generateNewQuote}
              onDismissError={() => setError("")}
            />
          </div>

          <QuoteHistory
            quotes={history}
            totalSaved={totalSaved}
            loadingHistory={loadingHistory}
            activeQuoteText={currentQuote?.quote_text}
            onSelectQuote={(item) => setCurrentQuote(item)}
          />
        </div>
      </main>

      <footer className="broadsheet-footer">
        <span>Quote Generator</span>
        <span aria-hidden="true">&bull;</span>
        <span>Flask + Requests + SQLite</span>
        <span aria-hidden="true">&bull;</span>
        <span>Curated Inspiration Archive</span>
      </footer>
    </div>
  );
}
