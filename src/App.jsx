import { useState, useEffect } from 'react';
import ISSSection from './components/ISSSection';
import NewsSection from './components/NewsSection';
import Chatbot from './components/Chatbot';
import { SpeedChart, NewsDistributionChart } from './components/Charts';
import { ToastContainer } from './toast';
import { useISS, useNews } from './hooks';

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');

  const issData = useISS();
  const { articles: topArticles } = useNews('top');
  const { articles: techArticles } = useNews('technology');
  const { articles: scienceArticles } = useNews('science');

  const articleCounts = {
    top: topArticles.length,
    technology: techArticles.length,
    science: scienceArticles.length,
  };
  const allArticles = [...topArticles, ...techArticles].slice(0, 10);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');

  return (
    <div className="app" data-theme={theme}>
      <ToastContainer />

      {/* ── Header ── */}
      <header className="site-header">
        <div>
          <div className="header-label">Mission Control Dashboard</div>
          <h1 className="header-title">Real-Time ISS and News Intelligence</h1>
        </div>
        <button className="theme-pill" onClick={toggleTheme}>
          {theme === 'dark' ? '☀️ Switch to Light' : '🌙 Switch to Dark'}
        </button>
      </header>

      {/* ── Single scrollable page ── */}
      <main className="page-scroll">

        {/* Row 1: ISS card (65%) + Speed chart (35%) */}
        <div className="iss-row">
          <ISSSection issData={issData} />
          <div className="speed-chart-card">
            <div className="speed-chart-title">⚡ ISS Speed Trend</div>
            <SpeedChart speedHistory={issData.speedHistory} />
          </div>
        </div>

        {/* Row 2: News accordion */}
        <NewsSection />

        {/* Row 3: News distribution chart */}
        <div className="dist-card">
          <div className="speed-chart-title">📊 News Distribution by Category</div>
          <NewsDistributionChart articleCounts={articleCounts} />
        </div>

      </main>

      <Chatbot issData={issData} newsArticles={allArticles} />
    </div>
  );
}
