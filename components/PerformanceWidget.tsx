'use client';

import { useMemo } from 'react';

type Metric = { label: string; value: number; note?: string };

function clamp(n: number) {
  return Math.max(0, Math.min(100, n));
}

export default function PerformanceWidget() {
  const languages: Metric[] = [
    { label: 'Tagalog', value: 100, note: 'Native' },
    { label: 'English', value: 95, note: 'Fluent' },
    { label: 'Thai', value: 70, note: 'Intermediate' },
    { label: 'Arabic', value: 35, note: 'Beginner' },
  ];

  const expertise: Metric[] = [
    { label: 'Fine Dining', value: 96 },
    { label: 'Leadership', value: 94 },
    { label: 'Operations', value: 92 },
    { label: 'Menus', value: 93 },
    { label: 'Mixology', value: 88 },
    { label: 'Development', value: 86 },
  ];

  const radarPoints = useMemo(() => {
    const cx = 92;
    const cy = 92;
    const radius = 70;

    return expertise
      .map((metric, index) => {
        const angle = (Math.PI * 2 * index) / expertise.length - Math.PI / 2;
        const valueRadius = radius * (clamp(metric.value) / 100);
        const x = cx + Math.cos(angle) * valueRadius;
        const y = cy + Math.sin(angle) * valueRadius;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [expertise]);

  return (
    <section className="perf-widget" aria-label="Skills Profile">
      <header className="perf-head">
        <div>
          <p className="perf-kicker">Profile Index</p>
          <h3 className="perf-title">Craft & Capability</h3>
        </div>

        <div className="perf-seal" aria-hidden="true">
          AH
        </div>
      </header>

      <div className="perf-hero">
        <div className="perf-score">
          <span>94</span>
          <small>Core Strength</small>
        </div>

        <div>
          <p className="perf-hero-title">Culinary leadership, operations, and creative development.</p>
          <p className="perf-hero-copy">
            A refined overview of language ability, leadership range, and professional focus.
          </p>
        </div>
      </div>

      <div className="perf-grid">
        <div className="perf-card perf-card--radar">
          <div className="perf-row">
            <h4>Expertise Map</h4>
            <span>Strength</span>
          </div>

          <div className="radar-wrap">
            <svg viewBox="0 0 184 184" className="radar" role="img" aria-label="Expertise radar chart">
              <defs>
                <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(240,185,74,0.38)" />
                  <stop offset="100%" stopColor="rgba(240,185,74,0)" />
                </radialGradient>
                <linearGradient id="radarGold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#F0B94A" />
                  <stop offset="100%" stopColor="#9B6A20" />
                </linearGradient>
              </defs>

              <circle cx="92" cy="92" r="78" fill="url(#radarGlow)" />
              <circle cx="92" cy="92" r="70" className="radar-ring" />
              <circle cx="92" cy="92" r="48" className="radar-ring" />
              <circle cx="92" cy="92" r="26" className="radar-ring" />

              {expertise.map((metric, index) => {
                const angle = (Math.PI * 2 * index) / expertise.length - Math.PI / 2;
                const x = 92 + Math.cos(angle) * 74;
                const y = 92 + Math.sin(angle) * 74;

                return (
                  <line
                    key={metric.label}
                    x1="92"
                    y1="92"
                    x2={x}
                    y2={y}
                    className="radar-axis"
                  />
                );
              })}

              <polygon points={radarPoints} className="radar-shape" />
              <polyline points={`${radarPoints} ${radarPoints.split(' ')[0]}`} className="radar-line" />

              {expertise.map((metric, index) => {
                const angle = (Math.PI * 2 * index) / expertise.length - Math.PI / 2;
                const valueRadius = 70 * (clamp(metric.value) / 100);
                const x = 92 + Math.cos(angle) * valueRadius;
                const y = 92 + Math.sin(angle) * valueRadius;

                return <circle key={metric.label} cx={x} cy={y} r="3.8" className="radar-dot" />;
              })}
            </svg>
          </div>
        </div>

        <div className="perf-card">
          <div className="perf-row">
            <h4>Languages</h4>
            <span>Range</span>
          </div>

          <div className="language-grid">
            {languages.map((language) => (
              <article key={language.label} className="language-card">
                <div>
                  <strong>{language.label}</strong>
                  <small>{language.note}</small>
                </div>
                <span>{clamp(language.value)}%</span>
              </article>
            ))}
          </div>
        </div>
      </div>

      <div className="perf-card perf-card--wide">
        <div className="perf-row">
          <h4>Professional Focus</h4>
          <span>Editorial View</span>
        </div>

        <div className="focus-list">
          {expertise.map((metric) => (
            <div key={metric.label} className="focus-item">
              <div className="focus-top">
                <span>{metric.label}</span>
                <strong>{clamp(metric.value)}%</strong>
              </div>
              <div className="focus-track">
                <div className="focus-fill" style={{ ['--p' as string]: `${clamp(metric.value)}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <style jsx>{`
        .perf-widget {
          position: relative;
          overflow: hidden;
          border-radius: 24px;
          padding: 18px;
          color: #171d1f;
          background:
            radial-gradient(circle at 20% 0%, rgba(240, 185, 74, 0.2), transparent 34%),
            linear-gradient(145deg, rgba(255, 255, 255, 0.96), rgba(245, 240, 230, 0.78));
          border: 1px solid rgba(214, 161, 58, 0.22);
          box-shadow: 0 24px 70px rgba(11, 15, 16, 0.12);
        }

        .perf-widget::before {
          content: '';
          position: absolute;
          inset: -35%;
          background: conic-gradient(
            from 180deg,
            transparent,
            rgba(214, 161, 58, 0.08),
            rgba(255, 200, 90, 0.16),
            transparent,
            rgba(214, 161, 58, 0.08),
            transparent
          );
          animation: spinGlow 18s linear infinite;
          pointer-events: none;
        }

        .perf-head,
        .perf-hero,
        .perf-grid,
        .perf-card {
          position: relative;
          z-index: 1;
        }

        .perf-head {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 14px;
          margin-bottom: 14px;
        }

        .perf-kicker {
          margin: 0 0 4px;
          color: #9b6a20;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 0.16em;
          text-transform: uppercase;
        }

        .perf-title {
          margin: 0;
          font-size: 20px;
          line-height: 1.05;
          letter-spacing: -0.04em;
          font-weight: 950;
        }

        .perf-seal {
          width: 44px;
          height: 44px;
          border-radius: 16px;
          display: grid;
          place-items: center;
          color: #171d1f;
          font-weight: 950;
          font-size: 14px;
          background: linear-gradient(135deg, #f0b94a, #d6a13a);
          box-shadow: 0 14px 32px rgba(214, 161, 58, 0.3);
          border: 1px solid rgba(155, 106, 32, 0.26);
        }

        .perf-hero {
          display: grid;
          grid-template-columns: 92px 1fr;
          gap: 14px;
          align-items: center;
          padding: 14px;
          border-radius: 20px;
          border: 1px solid rgba(214, 161, 58, 0.2);
          background: rgba(255, 255, 255, 0.62);
          margin-bottom: 14px;
        }

        .perf-score {
          width: 82px;
          height: 82px;
          border-radius: 999px;
          display: grid;
          place-items: center;
          text-align: center;
          background:
            radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.92), rgba(240, 185, 74, 0.22)),
            conic-gradient(from 0deg, #d6a13a 0 94%, rgba(214, 161, 58, 0.16) 94% 100%);
          box-shadow: inset 0 0 0 8px rgba(255, 255, 255, 0.76), 0 14px 30px rgba(11, 15, 16, 0.1);
        }

        .perf-score span {
          display: block;
          font-size: 24px;
          font-weight: 950;
          line-height: 1;
        }

        .perf-score small {
          display: block;
          margin-top: 3px;
          font-size: 9px;
          font-weight: 800;
          color: rgba(23, 29, 31, 0.62);
          text-transform: uppercase;
          letter-spacing: 0.08em;
        }

        .perf-hero-title {
          margin: 0 0 5px;
          font-size: 14px;
          font-weight: 900;
          line-height: 1.25;
        }

        .perf-hero-copy {
          margin: 0;
          color: rgba(23, 29, 31, 0.66);
          font-size: 12px;
          line-height: 1.5;
        }

        .perf-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
        }

        .perf-card {
          border-radius: 20px;
          border: 1px solid rgba(214, 161, 58, 0.18);
          background: rgba(255, 255, 255, 0.66);
          box-shadow: 0 16px 38px rgba(11, 15, 16, 0.08);
          padding: 14px;
        }

        .perf-card--radar {
          background:
            radial-gradient(circle at center, rgba(240, 185, 74, 0.16), transparent 55%),
            rgba(255, 255, 255, 0.66);
        }

        .perf-card--wide {
          margin-top: 12px;
        }

        .perf-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 12px;
        }

        .perf-row h4 {
          margin: 0;
          font-size: 13px;
          font-weight: 950;
          letter-spacing: -0.02em;
        }

        .perf-row span {
          color: rgba(23, 29, 31, 0.58);
          font-size: 11px;
          font-weight: 850;
        }

        .radar-wrap {
          display: grid;
          place-items: center;
          min-height: 190px;
        }

        .radar {
          width: min(210px, 100%);
          height: auto;
          overflow: visible;
        }

        .radar-ring,
        .radar-axis {
          fill: none;
          stroke: rgba(155, 106, 32, 0.18);
          stroke-width: 1;
        }

        .radar-shape {
          fill: rgba(240, 185, 74, 0.2);
          animation: radarPulse 3.4s ease-in-out infinite;
        }

        .radar-line {
          fill: none;
          stroke: url(#radarGold);
          stroke-width: 2.6;
          stroke-linejoin: round;
          filter: drop-shadow(0 0 8px rgba(255, 200, 90, 0.5));
        }

        .radar-dot {
          fill: #d6a13a;
          stroke: #fff;
          stroke-width: 1.8;
          filter: drop-shadow(0 0 7px rgba(255, 200, 90, 0.65));
        }

        .language-grid {
          display: grid;
          gap: 8px;
        }

        .language-card {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 11px 12px;
          border-radius: 16px;
          background: rgba(245, 240, 230, 0.72);
          border: 1px solid rgba(214, 161, 58, 0.16);
        }

        .language-card strong {
          display: block;
          font-size: 13px;
          font-weight: 950;
        }

        .language-card small {
          display: block;
          margin-top: 3px;
          color: rgba(23, 29, 31, 0.58);
          font-size: 11px;
          font-weight: 750;
        }

        .language-card span {
          color: #9b6a20;
          font-size: 13px;
          font-weight: 950;
        }

        .focus-list {
          display: grid;
          gap: 10px;
        }

        .focus-top {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          align-items: center;
          margin-bottom: 6px;
        }

        .focus-top span,
        .focus-top strong {
          font-size: 12px;
          font-weight: 950;
        }

        .focus-top strong {
          color: #9b6a20;
        }

        .focus-track {
          height: 7px;
          border-radius: 999px;
          overflow: hidden;
          background: rgba(23, 29, 31, 0.1);
        }

        .focus-fill {
          height: 100%;
          width: var(--p);
          border-radius: inherit;
          background: linear-gradient(90deg, #9b6a20, #d6a13a, #f0b94a);
          box-shadow: 0 0 14px rgba(255, 200, 90, 0.38);
          animation: fillGlow 2.8s ease-in-out infinite;
        }

        @keyframes spinGlow {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes radarPulse {
          0%,
          100% {
            opacity: 0.74;
          }
          50% {
            opacity: 1;
          }
        }

        @keyframes fillGlow {
          0%,
          100% {
            filter: brightness(1);
          }
          50% {
            filter: brightness(1.13);
          }
        }

        @media (max-width: 560px) {
          .perf-widget {
            padding: 14px;
          }

          .perf-hero {
            grid-template-columns: 1fr;
          }

          .perf-score {
            width: 76px;
            height: 76px;
          }
        }
      `}</style>
    </section>
  );
}