import { useState } from 'react';
import { useNews } from '../hooks';
import { formatDate, truncate } from '../utils';
import { toast } from '../toast';

const CATEGORIES = ['top', 'technology', 'science', 'health', 'business', 'entertainment', 'sports'];
const CAT_ICONS = { top: '🌍', technology: '💻', science: '🔬', health: '❤️', business: '💼', entertainment: '🎬', sports: '⚽' };
const CAT_LABELS = { top: 'Top News', technology: 'Technology', science: 'Science', health: 'Health', business: 'Business', entertainment: 'Entertainment', sports: 'Sports' };

function SkeletonRows() {
  return Array.from({ length: 5 }).map((_, i) => (
    <div key={i} className="accordion-row">
      <div className="accordion-collapsed">
        <div className="skeleton acc-num" style={{ borderRadius: '50%' }} />
        <div className="skeleton acc-thumb" />
        <div className="acc-meta">
          <div className="skeleton" style={{ height: 11, width: '40%', marginBottom: 5 }} />
          <div className="skeleton" style={{ height: 10, width: '25%' }} />
        </div>
      </div>
    </div>
  ));
}

function AccordionRow({ article, index, expanded, onToggle }) {
  return (
    <div className="accordion-row" onClick={onToggle}>
      <div className="accordion-collapsed">
        <div className="acc-num">{index + 1}</div>
        {article.urlToImage ? (
          <img
            className="acc-thumb"
            src={article.urlToImage}
            alt=""
            onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
          />
        ) : null}
        <div className="acc-thumb-ph" style={{ display: article.urlToImage ? 'none' : 'flex' }}>📰</div>
        <div className="acc-meta">
          <div className="acc-source">{article.source?.name || 'Unknown'}</div>
          <div className="acc-date">{formatDate(article.publishedAt)}</div>
        </div>
        <span className={`acc-toggle ${expanded ? 'open' : ''}`}>▼</span>
      </div>
      {expanded && (
        <div className="acc-expanded" onClick={e => e.stopPropagation()}>
          <div className="acc-exp-title">{article.title}</div>
          {article.description && (
            <div className="acc-exp-desc">{truncate(article.description, 200)}</div>
          )}
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-sm"
            style={{ display: 'inline-flex' }}
          >
            Read Full Article ↗
          </a>
        </div>
      )}
    </div>
  );
}

export default function NewsSection() {
  const [category, setCategory] = useState('top');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [expandedIdx, setExpandedIdx] = useState(null);
  const { articles, loading, error, refresh } = useNews(category);

  const filtered = articles
    .filter(a => {
      if (!search) return true;
      const q = search.toLowerCase();
      return (a.title || '').toLowerCase().includes(q) ||
        (a.description || '').toLowerCase().includes(q) ||
        (a.source?.name || '').toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === 'date') return new Date(b.publishedAt) - new Date(a.publishedAt);
      if (sortBy === 'source') return (a.source?.name || '').localeCompare(b.source?.name || '');
      return 0;
    });

  const handleRefresh = () => { refresh(); toast.success(`${CAT_LABELS[category]} refreshed`); };
  const toggleRow = (i) => setExpandedIdx(prev => prev === i ? null : i);

  return (
    <div className="news-sp-card">
      {/* Header */}
      <div className="news-sp-header">
        <span className="news-sp-title">📰 Breaking News</span>
        <button className="btn btn-outline btn-sm" onClick={handleRefresh}>🔄 Refresh</button>
      </div>

      {/* Category tabs */}
      <div className="tab-bar">
        {CATEGORIES.map(c => (
          <button
            key={c}
            className={`tab ${category === c ? 'active' : ''}`}
            onClick={() => { setCategory(c); setExpandedIdx(null); }}
          >
            {CAT_ICONS[c]} {CAT_LABELS[c]}
          </button>
        ))}
      </div>

      {/* Search + Sort */}
      <div className="news-controls-row">
        <input
          className="search-box"
          placeholder="🔍 Search title, source, author…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ flex: 1 }}
        />
        <select className="select-box" value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="date">Sort by Date</option>
          <option value="source">Sort by Source</option>
        </select>
        <span style={{ fontSize: '0.8rem', color: 'var(--text3)', whiteSpace: 'nowrap' }}>
          {filtered.length} articles
        </span>
      </div>

      {error && (
        <div className="error-box" style={{ marginBottom: 12 }}>
          <p>⚠️ {error}</p>
          <p style={{ fontSize: '0.78rem', marginTop: 4 }}>
            Make sure <code>VITE_NEWS_API_KEY</code> is your <strong>newsdata.io</strong> key (starts with <code>pub_</code>).
          </p>
          <button className="btn btn-outline btn-sm" style={{ marginTop: 8 }} onClick={handleRefresh}>Retry</button>
        </div>
      )}

      {/* Accordion list */}
      <div className="accordion-list">
        {loading ? (
          <SkeletonRows />
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text3)', padding: '32px', fontSize: '0.88rem' }}>
            No articles found. Try a different search or category.
          </div>
        ) : (
          filtered.map((a, i) => (
            <AccordionRow
              key={i}
              article={a}
              index={i}
              expanded={expandedIdx === i}
              onToggle={() => toggleRow(i)}
            />
          ))
        )}
      </div>
    </div>
  );
}
