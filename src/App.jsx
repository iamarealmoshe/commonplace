import { useCallback, useEffect, useState } from 'react';

const fallbackQuotes = [
  { _id: 'f1', text: 'The only way out is through.', author: 'Robert Frost' },
  { _id: 'f2', text: 'Attention is the rarest and purest form of generosity.', author: 'Simone Weil' },
  { _id: 'f3', text: 'How we spend our days is, of course, how we spend our lives.', author: 'Annie Dillard' }
];

const apiBase = import.meta.env.VITE_API_URL || `http://${window.location.hostname || 'localhost'}:5001`;

function Arrow({ direction = 'right' }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={direction === 'right' ? 'M5 12h14m-5-5 5 5-5 5' : 'M19 12H5m5-5-5 5 5 5'} /></svg>;
}

export default function App() {
  const [quotes, setQuotes] = useState([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ text: '', author: '', submittedBy: '' });
  const [status, setStatus] = useState({ type: '', message: '' });

  useEffect(() => {
    fetch(`${apiBase}/api/quotes?limit=8`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setQuotes)
      .catch(() => setQuotes(fallbackQuotes))
      .finally(() => setLoading(false));
  }, []);

  const move = useCallback((direction) => {
    if (!quotes.length) return;
    setActive(current => (current + direction + quotes.length) % quotes.length);
  }, [quotes.length]);

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'ArrowRight') move(1);
      if (e.key === 'ArrowLeft') move(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  function parseJsonResponse(response) {
    const type = response.headers.get('content-type') || '';
    if (type.includes('application/json')) return response.json();
    return response.text().then(text => ({ message: text || 'Server returned an invalid response.' }));
  }

  async function surpriseMe() {
    setLoading(true);
    try {
      const response = await fetch(`${apiBase}/api/quotes/random`);
      const quote = await parseJsonResponse(response);
      if (!response.ok) throw new Error(quote.message || 'Could not fetch a random quote.');
      const existing = quotes.findIndex(q => q._id === quote._id);
      if (existing >= 0) setActive(existing);
      else { setQuotes(current => [quote, ...current]); setActive(0); }
    } catch {
      move(1);
    } finally { setLoading(false); }
  }

  async function submitQuote(e) {
    e.preventDefault();
    setStatus({ type: 'loading', message: 'Planting your words…' });
    try {
      const response = await fetch(`${apiBase}/api/quotes`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form)
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) throw new Error(data.message || 'Could not submit your quote.');
      setQuotes(current => [data, ...current]);
      setActive(0);
      setForm({ text: '', author: '', submittedBy: '' });
      setStatus({ type: 'success', message: 'It’s in the collection. Thank you.' });
    } catch (error) {
      setStatus({ type: 'error', message: error.message || 'Could not submit your quote.' });
    }
  }

  const quote = quotes[active];

  return <>
    <header className="nav">
      <a className="brand" href="#top"><span className="brand-mark">C</span> COMMONPLACE</a>
      <nav><a href="#collection">Collection</a><a href="#submit">Submit a quote</a></nav>
      <button className="surprise" onClick={surpriseMe}>Surprise me <span>↗</span></button>
    </header>

    <main id="top">
      <section className="hero" id="collection">
        <div className="eyebrow"><span />WORDS WORTH KEEPING</div>
        <h1>A quiet corner for<br/><em>thoughts that stay.</em></h1>
        <p className="intro">A growing collection of words that made someone pause,<br/>think, or see the world a little differently.</p>

        <div className={`quote-stage ${loading ? 'is-loading' : ''}`}>
          <span className="giant-mark">“</span>
          {quote && <article className="quote-card" key={quote._id}>
            <blockquote>{quote.text}</blockquote>
            <p>— {quote.author}</p>
          </article>}
          {!quote && !loading && <p className="empty">The collection is waiting for its first words.</p>}
          <span className="edition">No. {String(active + 1).padStart(2, '0')}</span>
        </div>

        <div className="carousel-controls">
          <button onClick={() => move(-1)} aria-label="Previous quote"><Arrow direction="left" /></button>
          <div className="progress"><span style={{ width: `${quotes.length ? ((active + 1) / quotes.length) * 100 : 0}%` }} /></div>
          <span>{String(active + 1).padStart(2, '0')} / {String(quotes.length).padStart(2, '0')}</span>
          <button onClick={() => move(1)} aria-label="Next quote"><Arrow /></button>
        </div>
      </section>

      <section className="submit-section" id="submit">
        <div className="submit-copy">
          <div className="eyebrow light"><span />ADD TO THE COLLECTION</div>
          <h2>What words have<br/><em>stayed with you?</em></h2>
          <p>Maybe they found you in a book, a conversation, or at exactly the right moment. Pass them on.</p>
          <div className="tiny-note">✦ &nbsp; Every submission becomes part of our shared collection.</div>
        </div>
        <form onSubmit={submitQuote}>
          <label>THE QUOTE <span>{form.text.length} / 500</span>
            <textarea required maxLength="500" placeholder="Write the words here…" value={form.text} onChange={e => setForm({...form, text: e.target.value})} />
          </label>
          <div className="form-row">
            <label>WHO SAID IT?<input required maxLength="100" placeholder="Author or source" value={form.author} onChange={e => setForm({...form, author: e.target.value})} /></label>
            <label>YOUR NAME <small>(OPTIONAL)</small><input maxLength="80" placeholder="Anonymous is fine" value={form.submittedBy} onChange={e => setForm({...form, submittedBy: e.target.value})} /></label>
          </div>
          <button className="submit-button" disabled={status.type === 'loading'}>Share this quote <Arrow /></button>
          {status.message && <p className={`status ${status.type}`}>{status.message}</p>}
        </form>
      </section>
    </main>

    <footer><a className="brand" href="#top"><span className="brand-mark">C</span> COMMONPLACE</a><p>Made for the words we carry.</p><p>© {new Date().getFullYear()} Commonplace</p></footer>
  </>;
}
