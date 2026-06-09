'use client';

import RevealOnScroll from '../../components/RevealOnScroll';
import Link from 'next/link';
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
  Line,
  Graticule,
  Sphere,
} from 'react-simple-maps';

type Principle = {
  title: string;
  text: string;
  coordinates: [number, number];
};

const geoUrl = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

const highlightedCountries = new Set([
  'Denmark',
  'Norway',
  'Italy',
  'Colombia',
  'Netherlands',
  'Singapore',
  'Japan',
  'Canada',
  'Thailand',
  'Brazil',
  'Kenya',
  'South Africa',
]);

export default function FoodEthos() {
  const principles: Principle[] = [
    {
      title: 'Quality and Freshness',
      text: 'Commitment to fresh, seasonal, and locally sourced ingredients ensures both superior taste and support for regional farmers and producers.',
      coordinates: [12.5683, 55.6761],
    },
    {
      title: 'Sustainability',
      text: 'Integrating environmental care, economic balance, and social equity into every aspect of food sourcing and service — aiming for a food system that benefits both people and the planet.',
      coordinates: [10.7522, 59.9139],
    },
    {
      title: 'Nutrition and Health',
      text: 'Designing menus that prioritize balanced, nutrient-dense meals and mindful eating, while avoiding excessive processing or artificial additives.',
      coordinates: [12.4964, 41.9028],
    },
    {
      title: 'Ethical Consideration',
      text: 'Choosing suppliers and partners who practice fair trade, uphold animal welfare, and ensure fair wages and working conditions for food industry workers.',
      coordinates: [-74.0721, 4.711],
    },
    {
      title: 'Waste Reduction',
      text: 'Minimizing waste through responsible meal planning, composting, and creative reuse of ingredients — turning efficiency into an act of sustainability.',
      coordinates: [4.9041, 52.3676],
    },
    {
      title: 'Global Awareness',
      text: 'Recognizing the global impact of food systems, supporting fair trade, food sovereignty, and sustainable practices that promote global equity and environmental stewardship.',
      coordinates: [103.8198, 1.3521],
    },
  ];

  return (
    <RevealOnScroll>
      <main className="ethos-page">
        <section className="ethos-hero fade-up">
          <div className="ethos-hero__content">
            <p className="ethos-hero__eyebrow">Food Ethos</p>
            <h1 className="ethos-hero__title">
              Food
              <span>Ethos</span>
            </h1>
            <p className="ethos-hero__subtitle">By Chef Alex</p>
          </div>
        </section>

        <section className="ethos-intro fade-up">
          <p className="ethos-intro__kicker">My Philosophy</p>
          <p>
            Food is more than nourishment — it is a connection to culture, environment, and community.
            My food ethos is built on sustainability, health, and ethical responsibility. I believe in
            using locally sourced, minimally processed ingredients that respect both the planet and
            the people behind them.
          </p>
        </section>

        <section className="ethos-map-panel fade-up">
          <div className="ethos-map">
            <div className="ethos-map__stage">
              <div className="scan-grid" aria-hidden="true" />
              <div className="scan-line" aria-hidden="true" />
              <div className="radar radar--one" aria-hidden="true" />
              <div className="radar radar--two" aria-hidden="true" />
              <div className="radar radar--three" aria-hidden="true" />

              <ComposableMap
                projection="geoMercator"
                projectionConfig={{
                  scale: 145,
                  center: [18, 14],
                }}
                className="ethos-map__geo"
              >
                <Sphere id="ethos-sphere" fill="rgba(255,255,255,0.26)" stroke="rgba(214,161,58,0.2)" strokeWidth={0.8} />
                <Graticule className="ethos-graticule" />

                <Geographies geography={geoUrl}>
                  {({ geographies }) =>
                    geographies.map((geo) => {
                      const countryName = String(geo.properties?.name || '');
                      const isHighlighted = highlightedCountries.has(countryName);

                      return (
                        <Geography
                          key={geo.rsmKey}
                          geography={geo}
                          className={`ethos-country ${isHighlighted ? 'is-highlighted' : ''}`}
                        />
                      );
                    })
                  }
                </Geographies>

                {principles.map((principle, index) => {
                  const next = principles[(index + 1) % principles.length];

                  return (
                    <Line
                      key={`${principle.title}-${next.title}`}
                      from={principle.coordinates}
                      to={next.coordinates}
                      className={`ethos-arc ethos-arc--${index + 1}`}
                    />
                  );
                })}

                {principles.map((principle, index) => (
                  <Marker key={principle.title} coordinates={principle.coordinates}>
                    <g className="ethos-marker" style={{ animationDelay: `${index * 160}ms` }}>
                      <circle r={42} className="ethos-marker__radar ethos-marker__radar--one" />
                      <circle r={29} className="ethos-marker__radar ethos-marker__radar--two" />
                      <circle r={18} className="ethos-marker__pulse" />
                      <circle r={7} className="ethos-marker__core" />
                      <text className="ethos-marker__label" y="-18">
                        {String(index + 1).padStart(2, '0')}
                      </text>
                    </g>
                  </Marker>
                ))}
              </ComposableMap>
            </div>

            <div className="map-cards">
              {principles.map((principle, index) => (
                <article
                  key={principle.title}
                  className="map-card"
                  style={{ ['--delay' as string]: `${index * 90}ms` }}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <h3>{principle.title}</h3>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="principles-panel fade-up">
          <div className="principles-head">
            <div>
              <p className="principles-eyebrow">Core Principles</p>
              <h2 className="principles-title">Core Principles</h2>
            </div>
          </div>

          <div className="principles-grid">
            {principles.map((principle, index) => (
              <article
                key={principle.title}
                className={`principle-card principle-card--${index + 1}`}
              >
                <span className="principle-index">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{principle.title}</h3>
                  <p>{principle.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="ethos-closing fade-up">
          <p>
            In essence, my food ethos is a commitment to craft cuisine that nourishes the body,
            respects the earth, and uplifts the people who make it possible — one mindful dish at a
            time.
          </p>
        </section>

        <section className="explore-block fade-up">
          <h3 className="explore-block__title">Explore</h3>
          <div className="explore-block__links">
            <Link className="btn btn--primary btn--sm" href="/blog">
              Culinary Journal →
            </Link>
            <Link className="btn btn--ghost btn--sm" href="/stories-on-a-plate">
              Stories on a Plate →
            </Link>
            <Link className="btn btn--ghost btn--sm" href="/in-the-glass">
              In the Glass →
            </Link>
            <Link className="btn btn--ghost btn--sm" href="/off-duty">
              Off Duty →
            </Link>
          </div>
        </section>

        <style jsx>{`
          .ethos-page {
            width: min(1240px, calc(100% - 32px));
            margin: 0 auto;
            padding: 112px 0 64px;
            color: #171d1f;
          }

          .ethos-hero {
            position: relative;
            overflow: hidden;
            min-height: clamp(320px, 38vw, 560px);
            display: grid;
            align-items: center;
            padding: clamp(28px, 5vw, 72px);
            margin-bottom: 24px;
            border-radius: 38px;
            border: 1px solid rgba(214, 161, 58, 0.22);
            background:
              radial-gradient(circle at 14% 10%, rgba(240, 185, 74, 0.22), transparent 34%),
              radial-gradient(circle at 82% 24%, rgba(255, 200, 90, 0.16), transparent 30%),
              linear-gradient(135deg, rgba(255, 255, 255, 0.98), rgba(245, 240, 230, 0.82));
            box-shadow: 0 34px 100px rgba(11, 15, 16, 0.12);
          }

          .ethos-hero::before {
            content: '';
            position: absolute;
            inset: 22px;
            border-radius: 30px;
            border: 1px solid rgba(214, 161, 58, 0.14);
            pointer-events: none;
          }

          .ethos-hero::after {
            content: '';
            position: absolute;
            inset: -40%;
            background: conic-gradient(
              from 180deg,
              transparent,
              rgba(214, 161, 58, 0.08),
              rgba(255, 200, 90, 0.16),
              transparent,
              rgba(214, 161, 58, 0.08),
              transparent
            );
            animation: ambientSpin 28s linear infinite;
            pointer-events: none;
          }

          .ethos-hero__content {
            position: relative;
            z-index: 1;
            max-width: 980px;
          }

          .ethos-hero__eyebrow,
          .principles-eyebrow,
          .ethos-intro__kicker {
            margin: 0 0 14px;
            color: #9b6a20;
            font-size: 11px;
            font-weight: 950;
            letter-spacing: 0.2em;
            text-transform: uppercase;
          }

          .ethos-hero__title {
            margin: 0;
            max-width: 1040px;
            color: #111;
            font-size: clamp(70px, 12vw, 172px);
            line-height: 0.76;
            letter-spacing: -0.095em;
            text-transform: uppercase;
          }

          .ethos-hero__title span {
            display: block;
            margin-top: 16px;
            font-size: clamp(48px, 7vw, 116px);
            line-height: 0.88;
            font-weight: 700;
            letter-spacing: -0.075em;
            text-transform: none;
          }

          .ethos-hero__subtitle {
            max-width: 680px;
            margin: 32px 0 0;
            color: rgba(23, 29, 31, 0.66);
            font-size: clamp(15px, 1.5vw, 19px);
            line-height: 1.72;
          }

          .ethos-intro,
          .ethos-map-panel,
          .principles-panel,
          .ethos-closing,
          .explore-block {
            border: 1px solid rgba(214, 161, 58, 0.18);
            background: rgba(255, 255, 255, 0.78);
            box-shadow: 0 22px 70px rgba(11, 15, 16, 0.1);
            backdrop-filter: blur(16px);
          }

          .ethos-intro {
            margin-bottom: 24px;
            padding: clamp(24px, 4vw, 42px);
            border-radius: 34px;
          }

          .ethos-intro p:last-child {
            margin: 0;
            max-width: 980px;
            color: rgba(23, 29, 31, 0.76);
            font-size: clamp(16px, 1.5vw, 21px);
            line-height: 1.78;
            font-weight: 600;
            letter-spacing: -0.02em;
          }

          .ethos-map-panel {
            position: relative;
            overflow: hidden;
            margin-bottom: 24px;
            padding: clamp(16px, 3vw, 34px);
            border-radius: 38px;
            background:
              radial-gradient(circle at 18% 12%, rgba(240, 185, 74, 0.16), transparent 32%),
              radial-gradient(circle at 88% 22%, rgba(255, 200, 90, 0.14), transparent 28%),
              rgba(255, 255, 255, 0.78);
          }

          .ethos-map {
            display: grid;
            grid-template-columns: minmax(0, 1.38fr) minmax(280px, 0.62fr);
            gap: 24px;
            align-items: center;
          }

          .ethos-map__stage {
            position: relative;
            overflow: hidden;
            min-height: 560px;
            border-radius: 34px;
            border: 1px solid rgba(214, 161, 58, 0.22);
            background:
              radial-gradient(circle at 26% 24%, rgba(240, 185, 74, 0.18), transparent 30%),
              radial-gradient(circle at 76% 70%, rgba(255, 200, 90, 0.14), transparent 28%),
              linear-gradient(135deg, rgba(255, 255, 255, 0.88), rgba(245, 240, 230, 0.7));
            box-shadow:
              inset 0 0 0 1px rgba(255, 255, 255, 0.58),
              inset 0 0 80px rgba(255, 200, 90, 0.1),
              0 28px 70px rgba(11, 15, 16, 0.12);
          }

          .ethos-map__stage::before {
            content: '';
            position: absolute;
            inset: -35%;
            background: conic-gradient(
              from 180deg,
              transparent,
              rgba(214, 161, 58, 0.08),
              rgba(255, 200, 90, 0.14),
              transparent,
              rgba(214, 161, 58, 0.08),
              transparent
            );
            animation: ambientSpin 30s linear infinite;
            pointer-events: none;
          }

          .ethos-map__stage::after {
            content: '';
            position: absolute;
            inset: 0;
            background:
              linear-gradient(90deg, transparent 0%, rgba(255, 200, 90, 0.12) 50%, transparent 100%),
              linear-gradient(180deg, rgba(255, 255, 255, 0.24), transparent 18%, transparent 82%, rgba(255, 255, 255, 0.22));
            mix-blend-mode: multiply;
            opacity: 0.52;
            pointer-events: none;
          }

          .scan-grid {
            position: absolute;
            inset: 0;
            z-index: 2;
            pointer-events: none;
            opacity: 0.38;
            background-image:
              linear-gradient(rgba(155, 106, 32, 0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(155, 106, 32, 0.1) 1px, transparent 1px);
            background-size: 42px 42px;
            mask-image: radial-gradient(circle at center, black 0%, black 62%, transparent 86%);
          }

          .scan-line {
            position: absolute;
            z-index: 5;
            left: -20%;
            top: 0;
            width: 24%;
            height: 100%;
            background: linear-gradient(
              90deg,
              transparent,
              rgba(255, 200, 90, 0.18),
              rgba(214, 161, 58, 0.18),
              transparent
            );
            filter: blur(2px);
            animation: scanSweep 5.6s ease-in-out infinite;
            pointer-events: none;
          }

          .radar {
            position: absolute;
            z-index: 4;
            width: 220px;
            height: 220px;
            border-radius: 999px;
            border: 1px solid rgba(214, 161, 58, 0.18);
            background:
              radial-gradient(circle, rgba(255, 200, 90, 0.12), transparent 62%),
              conic-gradient(from 0deg, transparent, rgba(214, 161, 58, 0.28), transparent 38%);
            filter: drop-shadow(0 0 24px rgba(255, 200, 90, 0.18));
            animation: radarSpin 6s linear infinite;
            pointer-events: none;
          }

          .radar::before,
          .radar::after {
            content: '';
            position: absolute;
            inset: 24px;
            border-radius: inherit;
            border: 1px solid rgba(214, 161, 58, 0.16);
          }

          .radar::after {
            inset: 58px;
          }

          .radar--one {
            left: 13%;
            top: 18%;
          }

          .radar--two {
            right: 12%;
            top: 24%;
            width: 180px;
            height: 180px;
            animation-duration: 7.8s;
            animation-direction: reverse;
          }

          .radar--three {
            right: 20%;
            bottom: 12%;
            width: 250px;
            height: 250px;
            animation-duration: 9.2s;
          }

          :global(.ethos-map__geo) {
            position: relative;
            z-index: 3;
            width: 100%;
            height: 100%;
            min-height: 560px;
            display: block;
            animation: geoFloat 8s ease-in-out infinite;
          }

          :global(.ethos-sphere) {
            fill: rgba(255, 255, 255, 0.26);
            stroke: rgba(214, 161, 58, 0.2);
            stroke-width: 0.8;
          }

          :global(.ethos-graticule) {
            fill: none;
            stroke: rgba(155, 106, 32, 0.18);
            stroke-width: 0.45;
            stroke-dasharray: 2 7;
            animation: graticulePulse 4s ease-in-out infinite;
          }

          :global(.ethos-country) {
            fill: rgba(37, 43, 45, 0.13);
            stroke: rgba(155, 106, 32, 0.2);
            stroke-width: 0.45;
            outline: none;
            transition:
              fill 180ms ease,
              stroke 180ms ease,
              filter 180ms ease;
          }

          :global(.ethos-country.is-highlighted) {
            fill: rgba(214, 161, 58, 0.32);
            stroke: rgba(155, 106, 32, 0.58);
            stroke-width: 0.72;
            filter: drop-shadow(0 0 9px rgba(255, 200, 90, 0.5));
            animation: countryPulse 3.6s ease-in-out infinite;
          }

          :global(.ethos-country:hover) {
            fill: rgba(240, 185, 74, 0.38);
            stroke: rgba(155, 106, 32, 0.7);
            filter: drop-shadow(0 0 13px rgba(255, 200, 90, 0.58));
          }

          :global(.ethos-arc) {
            fill: none;
            stroke: #d6a13a;
            stroke-width: 2.2;
            stroke-linecap: round;
            stroke-dasharray: 10 12;
            opacity: 0.82;
            filter: drop-shadow(0 0 10px rgba(255, 200, 90, 0.68));
            animation: dashMove 3s linear infinite;
          }

          :global(.ethos-arc--2) {
            animation-delay: 240ms;
          }

          :global(.ethos-arc--3) {
            animation-delay: 480ms;
          }

          :global(.ethos-arc--4) {
            animation-delay: 720ms;
          }

          :global(.ethos-arc--5) {
            animation-delay: 960ms;
          }

          :global(.ethos-arc--6) {
            animation-delay: 1200ms;
          }

          :global(.ethos-marker) {
            animation: markerFloat 3.6s ease-in-out infinite;
          }

          :global(.ethos-marker__radar) {
            fill: none;
            stroke: rgba(255, 200, 90, 0.38);
            stroke-width: 1.2;
            transform-box: fill-box;
            transform-origin: center;
            animation: markerRadar 2.8s ease-out infinite;
          }

          :global(.ethos-marker__radar--two) {
            animation-delay: 900ms;
          }

          :global(.ethos-marker__pulse) {
            fill: rgba(240, 185, 74, 0.22);
            stroke: rgba(214, 161, 58, 0.78);
            stroke-width: 2;
            transform-box: fill-box;
            transform-origin: center;
            animation: markerPulse 2.6s ease-in-out infinite;
          }

          :global(.ethos-marker__core) {
            fill: #d6a13a;
            stroke: rgba(255, 255, 255, 0.95);
            stroke-width: 2.4;
            filter: drop-shadow(0 0 10px rgba(255, 200, 90, 0.82));
          }

          :global(.ethos-marker__label) {
            font-size: 10px;
            font-weight: 900;
            text-anchor: middle;
            fill: #171d1f;
            paint-order: stroke;
            stroke: rgba(255, 255, 255, 0.88);
            stroke-width: 3;
          }

          .map-cards {
            display: grid;
            gap: 12px;
          }

          .map-card {
            padding: 16px;
            border-radius: 22px;
            border: 1px solid rgba(214, 161, 58, 0.18);
            background: rgba(255, 255, 255, 0.78);
            box-shadow: 0 16px 42px rgba(11, 15, 16, 0.08);
            animation: cardFloat 4.5s ease-in-out infinite;
            animation-delay: var(--delay);
          }

          .map-card span {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            height: 28px;
            min-width: 42px;
            margin-bottom: 10px;
            padding: 0 11px;
            border-radius: 999px;
            color: #171d1f;
            background: linear-gradient(135deg, #f0b94a, #d6a13a);
            box-shadow: 0 10px 24px rgba(214, 161, 58, 0.24);
            font-size: 11px;
            font-weight: 950;
            letter-spacing: 0.08em;
          }

          .map-card h3 {
            margin: 0;
            color: #171d1f;
            font-size: clamp(18px, 2vw, 28px);
            line-height: 1;
            letter-spacing: -0.05em;
          }

          .principles-panel {
            border-radius: 38px;
            padding: clamp(16px, 3vw, 34px);
            margin-bottom: 24px;
          }

          .principles-head {
            margin-bottom: 30px;
          }

          .principles-title {
            margin: 0;
            color: #171d1f;
            font-size: clamp(40px, 5vw, 82px);
            line-height: 0.92;
            letter-spacing: -0.085em;
          }

          .principles-grid {
            display: grid;
            grid-template-columns: repeat(6, minmax(0, 1fr));
            gap: 24px;
            align-items: stretch;
          }

          .principle-card {
            grid-column: span 2;
            min-height: 300px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            gap: 24px;
            padding: clamp(20px, 3vw, 30px);
            border-radius: 32px;
            border: 1px solid rgba(214, 161, 58, 0.18);
            background:
              radial-gradient(circle at top right, rgba(240, 185, 74, 0.13), transparent 34%),
              rgba(255, 255, 255, 0.78);
            box-shadow: 0 18px 54px rgba(11, 15, 16, 0.09);
            transition:
              transform 220ms ease,
              box-shadow 220ms ease,
              border-color 220ms ease;
          }

          .principle-card--1,
          .principle-card--6 {
            grid-column: span 3;
          }

          .principle-card:hover {
            transform: translateY(-5px);
            border-color: rgba(214, 161, 58, 0.36);
            box-shadow: 0 36px 94px rgba(11, 15, 16, 0.16);
          }

          .principle-index {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: fit-content;
            height: 30px;
            min-width: 46px;
            padding: 0 12px;
            border-radius: 999px;
            color: #171d1f;
            background: linear-gradient(135deg, #f0b94a, #d6a13a);
            box-shadow: 0 10px 24px rgba(214, 161, 58, 0.24);
            font-size: 11px;
            font-weight: 950;
            letter-spacing: 0.08em;
          }

          .principle-card h3 {
            margin: 0 0 14px;
            color: #171d1f;
            font-size: clamp(24px, 3vw, 42px);
            line-height: 1;
            letter-spacing: -0.06em;
          }

          .principle-card p {
            margin: 0;
            color: rgba(23, 29, 31, 0.74);
            font-size: 14.5px;
            line-height: 1.78;
            font-weight: 600;
          }

          .ethos-closing {
            margin-bottom: 24px;
            padding: clamp(24px, 4vw, 46px);
            border-radius: 34px;
            text-align: center;
          }

          .ethos-closing p {
            max-width: 920px;
            margin: 0 auto;
            color: rgba(23, 29, 31, 0.82);
            font-size: clamp(18px, 2vw, 28px);
            line-height: 1.58;
            font-weight: 750;
            letter-spacing: -0.04em;
          }

          .explore-block {
            padding: 26px;
            border-radius: 34px;
            text-align: center;
            background:
              radial-gradient(circle at top right, rgba(240, 185, 74, 0.13), transparent 34%),
              rgba(255, 255, 255, 0.82);
          }

          .explore-block__title {
            margin: 0 0 14px;
            color: #171d1f;
            font-size: 24px;
            letter-spacing: -0.04em;
          }

          .explore-block__links {
            display: flex;
            justify-content: center;
            gap: 10px;
            flex-wrap: wrap;
          }

          @keyframes ambientSpin {
            to {
              transform: rotate(360deg);
            }
          }

          @keyframes geoFloat {
            0%,
            100% {
              transform: translateY(0) scale(1);
            }
            50% {
              transform: translateY(-7px) scale(1.018);
            }
          }

          @keyframes graticulePulse {
            0%,
            100% {
              opacity: 0.44;
            }
            50% {
              opacity: 0.82;
            }
          }

          @keyframes countryPulse {
            0%,
            100% {
              filter: drop-shadow(0 0 6px rgba(255, 200, 90, 0.34));
            }
            50% {
              filter: drop-shadow(0 0 16px rgba(255, 200, 90, 0.7));
            }
          }

          @keyframes dashMove {
            to {
              stroke-dashoffset: -80;
            }
          }

          @keyframes markerFloat {
            0%,
            100% {
              transform: translateY(0);
            }
            50% {
              transform: translateY(-4px);
            }
          }

          @keyframes markerRadar {
            0% {
              transform: scale(0.25);
              opacity: 0.68;
            }
            100% {
              transform: scale(1.28);
              opacity: 0;
            }
          }

          @keyframes markerPulse {
            0%,
            100% {
              transform: scale(0.82);
              opacity: 0.58;
            }
            50% {
              transform: scale(1.65);
              opacity: 0.12;
            }
          }

          @keyframes radarSpin {
            to {
              transform: rotate(360deg);
            }
          }

          @keyframes scanSweep {
            0% {
              transform: translateX(0);
              opacity: 0;
            }
            16% {
              opacity: 1;
            }
            50% {
              opacity: 0.75;
            }
            84% {
              opacity: 1;
            }
            100% {
              transform: translateX(560%);
              opacity: 0;
            }
          }

          @keyframes cardFloat {
            0%,
            100% {
              transform: translateY(0);
            }
            50% {
              transform: translateY(-5px);
            }
          }

          @media (max-width: 1040px) {
            .ethos-map {
              grid-template-columns: 1fr;
            }

            .principle-card,
            .principle-card--1,
            .principle-card--6 {
              grid-column: span 3;
            }
          }

          @media (max-width: 760px) {
            .ethos-page {
              width: min(100% - 24px, 1240px);
              padding-top: 96px;
            }

            .ethos-hero,
            .ethos-intro,
            .ethos-map-panel,
            .principles-panel,
            .ethos-closing {
              border-radius: 28px;
            }

            .ethos-hero {
              min-height: 420px;
            }

            .ethos-map__stage {
              min-height: 360px;
              border-radius: 24px;
            }

            :global(.ethos-map__geo) {
              min-height: 360px;
            }

            .radar {
              width: 150px;
              height: 150px;
            }

            .principles-grid {
              grid-template-columns: 1fr;
            }

            .principle-card,
            .principle-card--1,
            .principle-card--6 {
              grid-column: auto;
              min-height: auto;
            }
          }
        `}</style>
      </main>
    </RevealOnScroll>
  );
}