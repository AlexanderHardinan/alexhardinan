'use client';

import ImageCard from '../../components/ImageCard';
import RevealOnScroll from '../../components/RevealOnScroll';
import Link from 'next/link';

type Feature = {
  src: string;
  title: string;
  caption: string;
};

export default function OffDuty() {
  const features: Feature[] = [
    {
      src: '/offduty/photo1.png',
      title: 'The Eye Behind the Lens',
      caption:
        'Exploring the world through photography — capturing light, emotion, and fleeting stories one frame at a time.',
    },
    {
      src: '/offduty/photo2.png',
      title: 'The Global Traveler',
      caption:
        'Journeys across cities and cultures inspire not only my cuisine but my worldview — discovery beyond the kitchen.',
    },
    {
      src: '/offduty/photo3.png',
      title: 'The Sporting Spirit',
      caption:
        'Precision and discipline are not confined to the kitchen. Running, diving, and adventure sports fuel my balance and clarity.',
    },
    {
      src: '/offduty/photo4.png',
      title: 'Style & Expression',
      caption:
        'Fashion and form share rhythm with flavor. Off duty, I find creativity through design, tailoring, and timeless aesthetics.',
    },
  ];

  return (
    <RevealOnScroll>
      <main className="offduty-page">
        <section className="offduty-hero fade-up">
          <div className="offduty-hero__content">
            <p className="offduty-hero__eyebrow">Off Duty</p>
            <h1 className="offduty-hero__title">
              Off
              <span>Duty</span>
            </h1>
            <p className="offduty-hero__subtitle">
              The world beyond the kitchen — where passion meets lifestyle.
            </p>
          </div>
        </section>

        <section className="offduty-showcase fade-up">
          <article className="feature-card feature-card--large">
            <div className="feature-media">
              <ImageCard src={features[0].src} alt={features[0].title} />
            </div>
            <div className="feature-caption">
              <span className="feature-index">01</span>
              <h2>{features[0].title}</h2>
              <p>{features[0].caption}</p>
            </div>
          </article>

          <div className="feature-stack">
            {features.slice(1).map((item, index) => (
              <article key={item.title} className="feature-card">
                <div className="feature-media">
                  <ImageCard src={item.src} alt={item.title} />
                </div>
                <div className="feature-caption">
                  <span className="feature-index">{String(index + 2).padStart(2, '0')}</span>
                  <h2>{item.title}</h2>
                  <p>{item.caption}</p>
                </div>
              </article>
            ))}
          </div>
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
            <Link className="btn btn--ghost btn--sm" href="/food-ethos">
              Food Ethos →
            </Link>
          </div>
        </section>

        <style jsx>{`
          .offduty-page {
            width: min(1240px, calc(100% - 32px));
            margin: 0 auto;
            padding: 112px 0 64px;
            color: #171d1f;
          }

          .offduty-hero {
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

          .offduty-hero::before {
            content: '';
            position: absolute;
            inset: 22px;
            border-radius: 30px;
            border: 1px solid rgba(214, 161, 58, 0.14);
            pointer-events: none;
          }

          .offduty-hero::after {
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

          .offduty-hero__content {
            position: relative;
            z-index: 1;
            max-width: 980px;
          }

          .offduty-hero__eyebrow {
            margin: 0 0 14px;
            color: #9b6a20;
            font-size: 11px;
            font-weight: 950;
            letter-spacing: 0.2em;
            text-transform: uppercase;
          }

          .offduty-hero__title {
            margin: 0;
            max-width: 1040px;
            color: #111;
            font-size: clamp(70px, 12vw, 172px);
            line-height: 0.76;
            letter-spacing: -0.095em;
            text-transform: uppercase;
          }

          .offduty-hero__title span {
            display: block;
            margin-top: 16px;
            font-size: clamp(48px, 7vw, 116px);
            line-height: 0.88;
            font-weight: 700;
            letter-spacing: -0.075em;
            text-transform: none;
          }

          .offduty-hero__subtitle {
            max-width: 680px;
            margin: 32px 0 0;
            color: rgba(23, 29, 31, 0.66);
            font-size: clamp(15px, 1.5vw, 19px);
            line-height: 1.72;
          }

          .offduty-showcase {
            display: grid;
            grid-template-columns: minmax(0, 1.2fr) minmax(320px, 0.8fr);
            gap: 24px;
            align-items: start;
            margin-bottom: 24px;
          }

          .feature-stack {
            display: grid;
            gap: 24px;
          }

          .feature-card,
          .explore-block {
            position: relative;
            overflow: visible;
            border: 1px solid rgba(214, 161, 58, 0.18);
            background: rgba(255, 255, 255, 0.78);
            box-shadow: 0 22px 70px rgba(11, 15, 16, 0.1);
            backdrop-filter: blur(16px);
          }

          .feature-card {
            border-radius: 34px;
            transition:
              transform 220ms ease,
              box-shadow 220ms ease,
              border-color 220ms ease;
          }

          .feature-card--large {
            border-radius: 38px;
          }

          .feature-card:hover {
            transform: translateY(-5px);
            border-color: rgba(214, 161, 58, 0.36);
            box-shadow: 0 36px 94px rgba(11, 15, 16, 0.16);
          }

          .feature-media {
            width: 100%;
            overflow: visible;
            padding: 12px;
            border-radius: inherit;
            background:
              radial-gradient(circle at 22% 0%, rgba(240, 185, 74, 0.12), transparent 34%),
              rgba(245, 240, 230, 0.45);
          }

          .feature-caption {
            width: calc(100% - 28px);
            margin: -6px auto 14px;
            padding: 18px;
            border-radius: 24px;
            border: 1px solid rgba(214, 161, 58, 0.18);
            background: rgba(255, 255, 255, 0.84);
            backdrop-filter: blur(16px);
            box-shadow: 0 16px 42px rgba(11, 15, 16, 0.1);
          }

          .feature-index {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            height: 28px;
            min-width: 42px;
            margin-bottom: 12px;
            padding: 0 11px;
            border-radius: 999px;
            color: #171d1f;
            background: linear-gradient(135deg, #f0b94a, #d6a13a);
            box-shadow: 0 10px 24px rgba(214, 161, 58, 0.24);
            font-size: 11px;
            font-weight: 950;
            letter-spacing: 0.08em;
          }

          .feature-caption h2 {
            margin: 0 0 10px;
            color: #171d1f;
            font-size: clamp(25px, 3vw, 46px);
            line-height: 0.95;
            letter-spacing: -0.065em;
          }

          .feature-caption p {
            margin: 0;
            color: rgba(23, 29, 31, 0.76);
            font-size: 14.5px;
            line-height: 1.72;
            font-weight: 600;
          }

          :global(.feature-media .image-card) {
            width: 100% !important;
            border-radius: inherit !important;
            overflow: visible !important;
            background: transparent !important;
            box-shadow: none !important;
          }

          :global(.feature-media img) {
            width: 100% !important;
            height: auto !important;
            object-fit: contain !important;
            display: block !important;
            border-radius: 24px !important;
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

          @media (max-width: 980px) {
            .offduty-showcase {
              grid-template-columns: 1fr;
            }

            .feature-stack {
              grid-template-columns: repeat(3, minmax(0, 1fr));
            }
          }

          @media (max-width: 760px) {
            .offduty-page {
              width: min(100% - 24px, 1240px);
              padding-top: 96px;
            }

            .offduty-hero {
              min-height: 420px;
              border-radius: 28px;
            }

            .feature-stack {
              grid-template-columns: 1fr;
            }

            .feature-card,
            .feature-card--large,
            .explore-block {
              border-radius: 28px;
            }

            .feature-caption p {
              font-size: 13.5px;
            }
          }
        `}</style>
      </main>
    </RevealOnScroll>
  );
}