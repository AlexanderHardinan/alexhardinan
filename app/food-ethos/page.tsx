'use client';

import RevealOnScroll from '../../components/RevealOnScroll';
import Link from 'next/link';

export default function FoodEthos() {
  const principles = [
    {
      title: 'Quality and Freshness',
      text: 'Commitment to fresh, seasonal, and locally sourced ingredients ensures both superior taste and support for regional farmers and producers.',
    },
    {
      title: 'Sustainability',
      text: 'Integrating environmental care, economic balance, and social equity into every aspect of food sourcing and service — aiming for a food system that benefits both people and the planet.',
    },
    {
      title: 'Nutrition and Health',
      text: 'Designing menus that prioritize balanced, nutrient-dense meals and mindful eating, while avoiding excessive processing or artificial additives.',
    },
    {
      title: 'Ethical Consideration',
      text: 'Choosing suppliers and partners who practice fair trade, uphold animal welfare, and ensure fair wages and working conditions for food industry workers.',
    },
    {
      title: 'Waste Reduction',
      text: 'Minimizing waste through responsible meal planning, composting, and creative reuse of ingredients — turning efficiency into an act of sustainability.',
    },
    {
      title: 'Global Awareness',
      text: 'Recognizing the global impact of food systems, supporting fair trade, food sovereignty, and sustainable practices that promote global equity and environmental stewardship.',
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

          @media (max-width: 1040px) {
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
            .principles-panel,
            .ethos-closing {
              border-radius: 28px;
            }

            .ethos-hero {
              min-height: 420px;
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