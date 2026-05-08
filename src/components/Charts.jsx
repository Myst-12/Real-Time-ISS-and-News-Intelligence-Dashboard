import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend, ArcElement, Filler,
} from 'chart.js';
import { useState } from 'react';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement, Filler);

const PALETTE = ['#6382ff','#a78bfa','#34d399','#fbbf24','#f87171','#fb923c','#60a5fa'];
const CATEGORIES = ['top','technology','science','health','business','entertainment','sports'];
const CAT_LABELS = ['Top News','Technology','Science','Health','Business','Entertainment','Sports'];

export function SpeedChart({ speedHistory }) {
  const labels = speedHistory.map(h => h.time);
  const speeds = speedHistory.map(h => h.speed);

  // Dynamic Y-axis: pad 300 km/h above/below actual data range so variation is visible
  const minSpeed = speeds.length ? Math.min(...speeds) : 26000;
  const maxSpeed = speeds.length ? Math.max(...speeds) : 29000;
  const pad = Math.max(300, (maxSpeed - minSpeed) * 0.4);

  const data = {
    labels,
    datasets: [{
      label: 'ISS Speed (km/h)',
      data: speeds,
      borderColor: '#6382ff',
      backgroundColor: 'rgba(99,130,255,0.12)',
      fill: true,
      tension: 0.35,
      pointRadius: speedHistory.length > 15 ? 2 : 4,
      pointBackgroundColor: '#6382ff',
      borderWidth: 2,
    }],
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 400 },
    plugins: {
      legend: { labels: { color: '#94a3b8', font: { size: 11 } } },
      tooltip: {
        callbacks: {
          label: ctx => `${Math.round(ctx.parsed.y).toLocaleString()} km/h`,
        },
      },
    },
    scales: {
      x: {
        ticks: { color: '#64748b', font: { size: 9 }, maxRotation: 45, maxTicksLimit: 10 },
        grid: { color: 'rgba(99,130,255,0.06)' },
      },
      y: {
        ticks: {
          color: '#64748b',
          font: { size: 10 },
          callback: v => `${Math.round(v).toLocaleString()}`,
          maxTicksLimit: 6,
        },
        grid: { color: 'rgba(99,130,255,0.06)' },
        min: Math.floor(minSpeed - pad),
        max: Math.ceil(maxSpeed + pad),
      },
    },
  };

  return (
    <div>
      {speedHistory.length < 2 ? (
        <div style={{ color:'var(--text3)', textAlign:'center', padding:'40px 20px', fontSize:'0.85rem' }}>
          ⏳ Collecting data… updates every 15s
        </div>
      ) : (
        <div style={{ height: 280, position: 'relative' }}>
          <Line data={data} options={options} />
        </div>
      )}
    </div>
  );
}


export function NewsDistributionChart({ articleCounts, onCategoryClick }) {
  const labels = CATEGORIES;
  const counts = labels.map(c => articleCounts[c] || 0);

  const data = {
    labels: CAT_LABELS,
    datasets: [{
      data: counts,
      backgroundColor: PALETTE.map(c => c + 'cc'),
      borderColor: PALETTE,
      borderWidth: 2,
      hoverOffset: 12,
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: { color: '#94a3b8', font: { size: 11 }, padding: 14, boxWidth: 14 },
      },
      tooltip: {
        callbacks: {
          label: ctx => ` ${ctx.label}: ${ctx.parsed} articles`,
        },
      },
    },
    onClick: (evt, elements) => {
      if (elements.length > 0 && onCategoryClick) {
        onCategoryClick(CATEGORIES[elements[0].index]);
      }
    },
  };

  return (
    <div className="chart-card">
      <div className="chart-title">📊 News by Category</div>
      <div className="chart-container" style={{ height: 260 }}>
        <Doughnut data={data} options={options} />
      </div>
      <div style={{ fontSize:'0.72rem', color:'var(--text3)', marginTop:8, textAlign:'center' }}>
        Click a segment to filter articles
      </div>
    </div>
  );
}
