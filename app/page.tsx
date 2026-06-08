// app/page.tsx
'use client';

import { useEffect } from 'react';

const countries = [
  { name: 'Thailand', x: 76, y: 55 },
  { name: 'Saudi Arabia', x: 58, y: 50 },
  { name: 'Philippines', x: 82, y: 57 },
  { name: 'United States', x: 21, y: 40 },
  { name: 'United Kingdom', x: 46, y: 34 },
  { name: 'Australia', x: 82, y: 75 },
  { name: 'Singapore', x: 76, y: 62 },
  { name: 'Malaysia', x: 75, y: 60 },
  { name: 'Qatar', x: 60, y: 51 },
  { name: 'UAE', x: 62, y: 52 },
  { name: 'Germany', x: 50, y: 36 },
  { name: 'Japan', x: 86, y: 42 },
];

const services = [
  {
    title: 'Website Development',
    copy: 'Premium Figma-style websites built for brands, chefs, restaurants, and businesses.',
  },
  {
    title: 'E-Commerce Solutions',
    copy: 'Conversion-focused product catalogs, carts, checkout flows, and store dashboards.',
  },
  {
    title: 'Hospitality Systems',
    copy: 'Operational platforms for inventory, costing, recipes, and team management.',
  },
  {
    title: 'SEO & Performance',
    copy: 'Fast, responsive, SEO-ready builds structured for modern digital visibility.',
  },
];

const projects = [
  'The Globe’s Heritage',
  'Gastronomist International',
  'The Culinary World Gazette',
  'Track Me Solutions',
];

export default function Page() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('show');
        });
      },
      { threshold: 0.12 }
    );

    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  return (
    <main className="home">
      <section className="hero">
        <div className="hero__content reveal">
          <p className="kicker">Executive Chef • Developer • Global Hospitality</p>
          <h1>
            Creating Premium <span>Hospitality & Web Solutions</span> Worldwide
          </h1>
          <p className="lead">
            Built from real-world hospitality leadership, modern gastronomy, and full-stack digital execution.
          </p>

          <div className="hero__actions">
            <a href="#services" className="btn btn--gold">Explore Services</a>
            <a href="/shop" className="btn btn--outline">View Shop</a>
          </div>
        </div>

        <div className="mapCard reveal" aria-label="Animated global map">
          <div className="mapGrid" />
          <svg className="world" viewBox="0 0 1000 500" role="img" aria-label="Highlighted global countries">
            <path className="land" d="M113 185l55-38 84 17 24 55-38 53-91-8-49-39zM311 145l98-50 94 19 32 67-68 72-109-8-58-47zM522 153l75-58 91 22 44 60-42 75-96 7-71-42zM710 196l75-34 93 25 35 67-37 63-92 14-65-53zM196 312l88-23 62 43-13 67-76 28-74-42zM563 296l74-20 55 44-19 77-83 17-48-55zM775 355l87-18 58 45-28 66-83 22-63-44z" />
            <path className="route route1" d="M500 250 C410 150, 250 130, 210 200" />
            <path className="route route2" d="M500 250 C570 160, 680 160, 760 240" />
            <path className="route route3" d="M500 250 C590 300, 700 330, 820 380" />
            <path className="route route4" d="M500 250 C460 190, 510 150, 550 180" />

            {countries.map((c, i) => (
              <g key={c.name}>
                <circle className="pulse" cx={c.x * 10} cy={c.y * 5} r="14" style={{ animationDelay: `${i * 0.18}s` }} />
                <circle className="pin" cx={c.x * 10} cy={c.y * 5} r="5" />
              </g>
            ))}
          </svg>
        </div>
      </section>

      <section className="countryPanel reveal">
        <div>
          <p className="small">Global Footprint</p>
          <h2>Countries Mentioned & Highlighted</h2>
        </div>
        <div className="countryGrid">
          {countries.map((c) => <span key={c.name}>⌖ {c.name}</span>)}
        </div>
      </section>

      <section className="stats reveal">
        <article><strong>12+</strong><span>Countries</span></article>
        <article><strong>4</strong><span>Core Projects</span></article>
        <article><strong>100%</strong><span>Responsive</span></article>
        <article><strong>Premium</strong><span>UI/UX Standard</span></article>
      </section>

      <section id="services" className="section reveal">
        <p className="kicker">What I Do</p>
        <h2>Solutions That Drive Results</h2>

        <div className="serviceGrid">
          {services.map((s) => (
            <article className="card" key={s.title}>
              <div className="icon">✦</div>
              <h3>{s.title}</h3>
              <p>{s.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section reveal">
        <p className="kicker">Projects</p>
        <h2>Built Around Hospitality, Media, and Technology</h2>

        <div className="projectGrid">
          {projects.map((p) => (
            <article className="project" key={p}>
              <span>◆</span>
              <h3>{p}</h3>
            </article>
          ))}
        </div>
      </section>

      <section className="cta reveal">
        <div>
          <p className="kicker">Let’s Build</p>
          <h2>Something premium, functional, and globally ready.</h2>
          <p>From hospitality platforms to luxury websites, the focus is always clarity, performance, and conversion.</p>
        </div>
        <a href="/shop" className="btn btn--gold">Start Project</a>
      </section>

      <style jsx>{`
        .home {
          min-height: 100vh;
          background:
            radial-gradient(circle at 20% 0%, rgba(240,185,74,0.13), transparent 32%),
            radial-gradient(circle at 85% 12%, rgba(255,200,90,0.1), transparent 34%),
            #0B0F10;
          color: #F5F0E6;
          padding: 110px 24px 70px;
          overflow: hidden;
        }

        .hero {
          max-width: 1240px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 0.9fr 1.15fr;
          gap: 34px;
          align-items: center;
        }

        .kicker,
        .small {
          color: #F0B94A;
          text-transform: uppercase;
          letter-spacing: 0.16em;
          font-size: 12px;
          font-weight: 800;
          margin: 0 0 12px;
        }

        h1,
        h2,
        h3,
        p {
          margin-top: 0;
        }

        h1 {
          font-size: clamp(42px, 6vw, 82px);
          line-height: 0.95;
          letter-spacing: -0.06em;
          margin-bottom: 22px;
        }

        h1 span,
        h2 span {
          color: #D6A13A;
        }

        h2 {
          font-size: clamp(28px, 3vw, 46px);
          line-height: 1.05;
          letter-spacing: -0.04em;
          margin-bottom: 16px;
        }

        .lead {
          color: #C9BFAE;
          line-height: 1.75;
          max-width: 620px;
          font-size: 16px;
        }

        .hero__actions {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          margin-top: 28px;
        }

        .btn {
          min-height: 46px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0 18px;
          border-radius: 999px;
          text-decoration: none;
          font-weight: 900;
          font-size: 13px;
          transition: transform 180ms ease, box-shadow 180ms ease;
        }

        .btn:hover {
          transform: translateY(-2px);
        }

        .btn--gold {
          color: #0B0F10;
          background: linear-gradient(135deg, #F0B94A, #D6A13A);
          box-shadow: 0 16px 42px rgba(255, 200, 90, 0.22);
        }

        .btn--outline {
          color: #F5F0E6;
          border: 1px solid rgba(185, 130, 35, 0.7);
          background: rgba(23, 29, 31, 0.68);
        }

        .mapCard {
          min-height: 520px;
          position: relative;
          border-radius: 30px;
          border: 1px solid rgba(185, 130, 35, 0.5);
          background:
            radial-gradient(circle at 50% 50%, rgba(255,200,90,0.1), transparent 34%),
            linear-gradient(145deg, rgba(23,29,31,0.96), rgba(11,15,16,0.98));
          box-shadow: 0 30px 100px rgba(0,0,0,0.5);
          overflow: hidden;
        }

        .mapGrid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(214,161,58,0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(214,161,58,0.06) 1px, transparent 1px);
          background-size: 34px 34px;
          mask-image: radial-gradient(circle, #000 20%, transparent 78%);
          animation: drift 16s linear infinite;
        }

        .world {
          width: 100%;
          height: 100%;
          position: absolute;
          inset: 0;
          padding: 28px;
        }

        .land {
          fill: rgba(37, 43, 45, 0.95);
          stroke: rgba(185, 130, 35, 0.46);
          stroke-width: 1.2;
        }

        .route {
          fill: none;
          stroke: #D6A13A;
          stroke-width: 1.4;
          stroke-dasharray: 8;
          opacity: 0.75;
          animation: dash 4s linear infinite;
          filter: drop-shadow(0 0 8px #FFC85A);
        }

        .pin {
          fill: #F0B94A;
          filter: drop-shadow(0 0 12px #FFC85A);
        }

        .pulse {
          fill: rgba(255, 200, 90, 0.2);
          animation: pulse 2.4s ease-in-out infinite;
        }

        .countryPanel,
        .stats,
        .section,
        .cta {
          max-width: 1240px;
          margin: 34px auto 0;
        }

        .countryPanel,
        .stats,
        .cta {
          border: 1px solid rgba(185, 130, 35, 0.5);
          background: rgba(23, 29, 31, 0.84);
          border-radius: 26px;
          padding: 24px;
          box-shadow: 0 24px 80px rgba(0,0,0,0.28);
        }

        .countryPanel {
          display: grid;
          grid-template-columns: 0.45fr 1fr;
          gap: 24px;
          align-items: center;
        }

        .countryGrid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
          color: #C9BFAE;
          font-size: 14px;
        }

        .countryGrid span {
          background: rgba(37, 43, 45, 0.82);
          border: 1px solid rgba(185, 130, 35, 0.26);
          padding: 10px 12px;
          border-radius: 999px;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
        }

        .stats article {
          text-align: center;
          padding: 20px;
          border-right: 1px solid rgba(185, 130, 35, 0.25);
        }

        .stats article:last-child {
          border-right: 0;
        }

        .stats strong {
          display: block;
          color: #F0B94A;
          font-size: clamp(30px, 4vw, 52px);
          line-height: 1;
        }

        .stats span {
          color: #C9BFAE;
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 0.12em;
        }

        .section {
          text-align: center;
          padding-top: 34px;
        }

        .serviceGrid,
        .projectGrid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 18px;
          margin-top: 24px;
          text-align: left;
        }

        .card,
        .project {
          border: 1px solid rgba(185, 130, 35, 0.46);
          background: linear-gradient(145deg, #171D1F, #0B0F10);
          border-radius: 24px;
          padding: 24px;
          min-height: 210px;
          transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
        }

        .card:hover,
        .project:hover {
          transform: translateY(-4px);
          border-color: #F0B94A;
          box-shadow: 0 24px 70px rgba(255,200,90,0.12);
        }

        .icon,
        .project span {
          color: #F0B94A;
          font-size: 38px;
          display: block;
          margin-bottom: 18px;
        }

        .card h3,
        .project h3 {
          color: #F5F0E6;
          margin-bottom: 10px;
        }

        .card p {
          color: #C9BFAE;
          line-height: 1.65;
          margin: 0;
        }

        .cta {
          display: flex;
          justify-content: space-between;
          gap: 24px;
          align-items: center;
        }

        .cta p {
          color: #C9BFAE;
          line-height: 1.6;
          margin-bottom: 0;
        }

        .reveal {
          opacity: 0;
          transform: translateY(22px);
          transition: opacity 700ms ease, transform 700ms ease;
        }

        .reveal.show {
          opacity: 1;
          transform: translateY(0);
        }

        @keyframes pulse {
          0%, 100% { transform: scale(0.65); opacity: 0.45; }
          50% { transform: scale(1.65); opacity: 0; }
        }

        @keyframes dash {
          to { stroke-dashoffset: -80; }
        }

        @keyframes drift {
          to { transform: translate3d(-34px, -34px, 0); }
        }

        @media (max-width: 980px) {
          .home {
            padding: 96px 16px 54px;
          }

          .hero,
          .countryPanel,
          .cta {
            grid-template-columns: 1fr;
          }

          .mapCard {
            min-height: 380px;
          }

          .countryGrid,
          .stats,
          .serviceGrid,
          .projectGrid {
            grid-template-columns: repeat(2, 1fr);
          }

          .cta {
            display: grid;
          }
        }

        @media (max-width: 620px) {
          h1 {
            font-size: 42px;
          }

          .countryGrid,
          .stats,
          .serviceGrid,
          .projectGrid {
            grid-template-columns: 1fr;
          }

          .stats article {
            border-right: 0;
            border-bottom: 1px solid rgba(185, 130, 35, 0.25);
          }

          .stats article:last-child {
            border-bottom: 0;
          }

          .mapCard {
            min-height: 300px;
          }
        }
      `}</style>
    </main>
  );
}