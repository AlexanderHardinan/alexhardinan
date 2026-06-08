'use client';

import { useEffect } from 'react';

type PressItem = {
  title: string;
  body: React.ReactNode;
  actionLabel: string;
  href: string;
};

export default function PressRelease() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('show');
        });
      },
      { threshold: 0.1 },
    );

    document.querySelectorAll('.fade-up').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const pressItems: PressItem[] = [
    {
      title: 'Featured in MSN News',
      body: (
        <>
          Chef Alex was named among the <strong>Top 5 Food Experts Changing the Way We Eat</strong> by MSN News,
          highlighting his impact on global dining trends and culinary innovation.
        </>
      ),
      actionLabel: 'MSN News',
      href: 'https://www.msn.com/en-us/health/nutrition/top-5-food-experts-who-are-changing-the-way-we-eat/ar-AA1NDetW?ocid=BingNewsSerp',
    },
    {
      title: 'Recognized by The Culinary World Gazette',
      body: (
        <>
          Chef Alex was featured as a <strong>Top Chef among Michelin-starred chefs</strong> in{' '}
          <em>The Culinary World Gazette</em>, celebrating his creative approach and his role in shaping contemporary
          gastronomy.
        </>
      ),
      actionLabel: 'The Culinary World Gazette',
      href: 'https://tcwgazette.com/top-chefs',
    },
    {
      title: 'Club Vivanova Gourmet Event',
      body: (
        <>
          Chef Alex hosted an exclusive <strong>Gourmet Fusion Dinner & Wine Masterclass</strong> in partnership with
          Club Vivanova Pattaya, held at <strong>The Globe’s Heritage by Chef Alex</strong>. The event showcased his
          signature fusion of international flavors with refined wine pairings.
        </>
      ),
      actionLabel: 'Club Vivanova Event',
      href: 'https://www.clubvivanova.com/events/24aug2025',
    },
    {
      title: 'Featured on NDTVi Thailand',
      body: (
        <>
          Chef Alex was featured on NDTVi Thailand’s YouTube channel, offering insights into his culinary philosophy and
          innovative dining experiences.
        </>
      ),
      actionLabel: 'YouTube – NDTVi Thailand',
      href: 'https://youtu.be/ZLaFL3aDfFQ?si=I9j3bb6wMVL3LrEN',
    },
  ];

  return (
    <main className="press-page">
      <section className="press-hero fade-up">
        <div className="press-hero__content">
          <p className="press-hero__eyebrow">Press Release</p>
          <h1 className="press-hero__title">Press Release</h1>
          <p className="press-hero__subtitle">
            Chef Alex: A Global Culinary Visionary Recognized Across Prestigious Platforms
          </p>
        </div>

        <div className="press-hero__stats" aria-label="Press overview">
          <span>MSN News</span>
          <span>The Culinary World Gazette</span>
          <span>Club Vivanova</span>
          <span>NDTVi Thailand</span>
        </div>
      </section>

      <section className="press-intro fade-up">
        <p>
          Chef Alex continues to gain international acclaim for his innovative approach to modern gastronomy and
          leadership in the culinary world. His dedication to elevating humble ingredients into refined creations has
          earned him recognition from leading global media and organizations.
        </p>
      </section>

      <section className="press-board" aria-label="Press highlights">
        {pressItems.map((item, index) => (
          <article key={item.title} className={`press-card fade-up press-card--${index + 1}`}>
            <div className="press-card__index">{String(index + 1).padStart(2, '0')}</div>

            <div className="press-card__body">
              <h2>{item.title}</h2>
              <p>{item.body}</p>
            </div>

            <a className="press-card__link" href={item.href} target="_blank" rel="noreferrer">
              {item.actionLabel}
            </a>
          </article>
        ))}
      </section>

      <style jsx>{`
        .press-page {
          width: min(1240px, calc(100% - 32px));
          margin: 0 auto;
          padding: 112px 0 64px;
          color: #171d1f;
        }

        .press-hero {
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

        .press-hero::before {
          content: '';
          position: absolute;
          inset: 22px;
          border-radius: 30px;
          border: 1px solid rgba(214, 161, 58, 0.14);
          pointer-events: none;
        }

        .press-hero::after {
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

        .press-hero__content {
          position: relative;
          z-index: 1;
          max-width: 980px;
        }

        .press-hero__eyebrow {
          margin: 0 0 14px;
          color: #9b6a20;
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.2em;
          text-transform: uppercase;
        }

        .press-hero__title {
          margin: 0;
          max-width: 1040px;
          color: #111;
          font-size: clamp(58px, 10vw, 142px);
          line-height: 0.82;
          letter-spacing: -0.09em;
          text-transform: uppercase;
        }

        .press-hero__subtitle {
          max-width: 720px;
          margin: 32px 0 0;
          color: rgba(23, 29, 31, 0.66);
          font-size: clamp(15px, 1.5vw, 19px);
          line-height: 1.72;
        }

        .press-hero__stats {
          position: relative;
          z-index: 1;
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          margin-top: 34px;
        }

        .press-hero__stats span {
          display: inline-flex;
          align-items: center;
          min-height: 38px;
          padding: 0 14px;
          border-radius: 999px;
          border: 1px solid rgba(214, 161, 58, 0.2);
          background: rgba(255, 255, 255, 0.64);
          backdrop-filter: blur(12px);
          color: rgba(23, 29, 31, 0.7);
          font-size: 12px;
          font-weight: 850;
        }

        .press-intro {
          margin-bottom: 24px;
          padding: clamp(22px, 3vw, 34px);
          border-radius: 34px;
          border: 1px solid rgba(214, 161, 58, 0.18);
          background: rgba(255, 255, 255, 0.78);
          box-shadow: 0 22px 70px rgba(11, 15, 16, 0.1);
          backdrop-filter: blur(16px);
        }

        .press-intro p {
          margin: 0;
          max-width: 980px;
          color: rgba(23, 29, 31, 0.76);
          font-size: clamp(16px, 1.5vw, 21px);
          line-height: 1.78;
          font-weight: 600;
          letter-spacing: -0.02em;
        }

        .press-board {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 24px;
          align-items: stretch;
        }

        .press-card {
          position: relative;
          min-height: 310px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 24px;
          padding: clamp(20px, 3vw, 30px);
          border-radius: 34px;
          border: 1px solid rgba(214, 161, 58, 0.18);
          background:
            radial-gradient(circle at top right, rgba(240, 185, 74, 0.13), transparent 34%),
            rgba(255, 255, 255, 0.78);
          box-shadow: 0 22px 70px rgba(11, 15, 16, 0.1);
          backdrop-filter: blur(16px);
          transition:
            transform 220ms ease,
            box-shadow 220ms ease,
            border-color 220ms ease;
        }

        .press-card:hover {
          transform: translateY(-5px);
          border-color: rgba(214, 161, 58, 0.36);
          box-shadow: 0 36px 94px rgba(11, 15, 16, 0.16);
        }

        .press-card--1,
        .press-card--4 {
          grid-column: span 3;
        }

        .press-card--2,
        .press-card--3 {
          grid-column: span 3;
        }

        .press-card__index {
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

        .press-card__body h2 {
          margin: 0 0 14px;
          color: #171d1f;
          font-size: clamp(24px, 3vw, 42px);
          line-height: 1;
          letter-spacing: -0.06em;
        }

        .press-card__body p {
          margin: 0;
          color: rgba(23, 29, 31, 0.74);
          font-size: 14.5px;
          line-height: 1.78;
          font-weight: 600;
        }

        .press-card__body strong {
          color: #171d1f;
          font-weight: 900;
        }

        .press-card__body em {
          color: #9b6a20;
          font-style: italic;
          font-weight: 800;
        }

        .press-card__link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: fit-content;
          min-height: 42px;
          padding: 0 16px;
          border-radius: 999px;
          text-decoration: none;
          color: #171d1f;
          font-size: 13px;
          font-weight: 950;
          background: rgba(255, 255, 255, 0.72);
          border: 1px solid rgba(214, 161, 58, 0.22);
          box-shadow: 0 12px 34px rgba(11, 15, 16, 0.08);
          transition:
            transform 160ms ease,
            background 160ms ease,
            box-shadow 160ms ease;
        }

        .press-card__link:hover {
          transform: translateY(-2px);
          background: linear-gradient(135deg, #f0b94a, #d6a13a);
          box-shadow: 0 18px 44px rgba(214, 161, 58, 0.24);
        }

        @keyframes ambientSpin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 980px) {
          .press-board {
            grid-template-columns: 1fr;
          }

          .press-card--1,
          .press-card--2,
          .press-card--3,
          .press-card--4 {
            grid-column: auto;
          }
        }

        @media (max-width: 760px) {
          .press-page {
            width: min(100% - 24px, 1240px);
            padding-top: 96px;
          }

          .press-hero,
          .press-intro,
          .press-card {
            border-radius: 28px;
          }

          .press-hero {
            min-height: 420px;
          }
        }
      `}</style>
    </main>
  );
}