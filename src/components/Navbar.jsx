export default function Navbar({ activeTab, setActiveTab, theme, toggleTheme }) {
  const tabs = [
    { id: 'iss', label: '🛸 ISS Tracker' },
    { id: 'news', label: '📰 News' },
    { id: 'charts', label: '📊 Charts' },
  ];

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span className="dot" />
        <span>ISS Command Center</span>
      </div>

      <div className="navbar-tabs">
        {tabs.map(t => (
          <button
            key={t.id}
            className={`nav-tab ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="navbar-actions">
        <button
          className="icon-btn"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
      </div>
    </nav>
  );
}
