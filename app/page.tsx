// app/page.tsx
'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import Bubbles from '../components/Bubbles';
import ImageCard from '../components/ImageCard';
import PerformanceWidget from '@/components/PerformanceWidget';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';

const globalCountries = [
  { name: 'Thailand', x: 76, y: 56 },
  { name: 'Saudi Arabia', x: 58, y: 50 },
  { name: 'Philippines', x: 82, y: 58 },
  { name: 'Singapore', x: 76, y: 63 },
  { name: 'Malaysia', x: 75, y: 61 },
  { name: 'UAE', x: 62, y: 52 },
  { name: 'Qatar', x: 60, y: 51 },
  { name: 'United Kingdom', x: 46, y: 35 },
  { name: 'Germany', x: 50, y: 37 },
  { name: 'Japan', x: 86, y: 43 },
  { name: 'Australia', x: 82, y: 76 },
  { name: 'United States', x: 21, y: 41 },
];

export default function Page() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('show');
        });
      },
      { threshold: 0.1 }
    );

    document
      .querySelectorAll('.fade-up, .fade-left, .fade-right')
      .forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  return (
    <main className="dash">
      <section className="dash-shell">
        <div className="dash-grid">
          {/* =========================
              LEFT: MAIN CANVAS
             ========================= */}
          <div className="dash-main">
            {/* ===== HERO PANEL (dashboard/editorial) ===== */}
            <section className="panel panel-hero fade-up" aria-label="Hero Panel">
              <div className="panel-hero__bg" aria-hidden="true">
                <Bubbles />
                <Image src="/hero.png" alt="" fill priority />
                <div className="panel-hero__shade" />
              </div>

              <div className="panel-hero__content">
                <div className="panel-hero__text">
                  <p className="panel-kicker">Executive Chef • Operations Leader • Full-Stack Developer</p>
                  <h1 className="panel-title">Alexander Hardinan</h1>
                  <p className="panel-subtitle">
                    Fine Dining & Luxury Hospitality • Founder of Gastronomist International •
                    Independent Full-Stack Developer
                  </p>

                  <div className="panel-actions">
                    <a className="btn btn--primary" href="#about">
                      About
                    </a>
                    <a className="btn btn--ghost" href="#gallery">
                      Gallery
                    </a>
                    <a className="btn btn--ghost" href="/blog">
                      Culinary Journal →
                    </a>
                  </div>
                </div>

                <div className="panel-hero__portrait">
                  <div className="portrait-frame">
                    <Image
                      src="/about-chef-v2.png"
                      alt="Chef Alex Portrait"
                      width={520}
                      height={520}
                      className="portrait-img"
                      priority
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* ===== ABOUT (as editorial panel) ===== */}
            <section className="panel fade-up" id="about" aria-label="About Panel">
              <div className="panel-head">
                <h2 className="panel-h2">About Chef Alex</h2>
                <p className="panel-lead">
                  Executive Chef | Operations Leader | Fine Dining & Luxury Hospitality | Founder of
                  Gastronomist International | Independent Full-Stack Developer
                </p>
              </div>

              <div className="panel-body">
                <div className="panel-split">
                  <div className="panel-copy fade-right">
                    <h3 className="panel-h3">As a Chef</h3>
                    <p>
                      Chef Alex is a visionary culinary leader recognized for precision, creativity, and a deep
                      respect for heritage. His philosophy centers on transforming seasonal, humble ingredients
                      into refined, luxurious creations—each dish telling a story through technique and flavor.
                    </p>
                    <p>
                      With a strong record in culinary management, Chef Alex successfully led three major brands
                      in Tabuk, Saudi Arabia, earning regional acclaim for his distinctive approach to fine dining.
                      He managed a brigade of 39 chefs, overseeing operations from concept to execution with excellence.
                    </p>
                    <p>
                      Chef Alex is also experienced in launching new establishments, collaborating with Michelin-starred
                      chefs and world-renowned sommeliers. His work reflects an international standard of luxury dining.
                    </p>
                    <p>
                      Currently, he leads <strong>The Globe’s Heritage by Chef Alex</strong> in Pattaya, Thailand,
                      elevating the city’s gastronomic reputation to rival Bangkok. Learn more at{' '}
                      <a href="https://www.theglobeasia.com" target="_blank" rel="noreferrer">
                        www.theglobeasia.com
                      </a>
                      .
                    </p>
                    <p>
                      Featured in MSN News among the{' '}
                      <strong>Top 5 Food Experts Who Are Changing the Way We Eat.</strong>{' '}
                      <a
                        href="https://www.msn.com/en-us/health/nutrition/top-5-food-experts-who-are-changing-the-way-we-eat/ar-AA1NDetW"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Read the article here.
                      </a>
                    </p>
                    <p>
                      His aspiration is clear — to earn a Michelin Star as a testament to his team’s dedication and
                      those who believe in his craft.
                    </p>
                  </div>

                  <div className="panel-media fade-left">
                    <Image
                      src="/about-manager.png"
                      alt="Chef Alex Management"
                      width={720}
                      height={720}
                      className="panel-image"
                    />

                    <div className="panel-gap" aria-hidden="true" />

                    <PerformanceWidget />
                  </div>
                </div>
              </div>
            </section>

            {/* ===== GLOBAL PRESENCE PANEL ===== */}
            <section className="panel fade-up global-presence" aria-label="Global Presence Panel">
              <div className="panel-head">
                <h2 className="panel-h2">Global Presence</h2>
                <p className="panel-lead">
                  A hospitality and technology footprint connected across countries, cultures, and professional networks.
                </p>
              </div>

              <div className="panel-body">
                <div className="global-presence__shell">
                  <div className="global-presence__copy fade-right">
                    <p className="global-presence__kicker">Animated Geo Map</p>
                    <h3 className="global-presence__title">Countries Mentioned & Highlighted</h3>
                    <p className="global-presence__text">
                      This interactive-style map highlights key countries connected to Chef Alex’s hospitality,
                      gastronomy, leadership, and digital development journey.
                    </p>

                    <div className="global-presence__stats">
                      <div>
                        <strong>12+</strong>
                        <span>Countries</span>
                      </div>
                      <div>
                        <strong>Global</strong>
                        <span>Hospitality</span>
                      </div>
                      <div>
                        <strong>Digital</strong>
                        <span>Development</span>
                      </div>
                    </div>
                  </div>

                  <div className="global-presence__map fade-left">
                    <div className="global-presence__grid" aria-hidden="true" />

                    <svg className="global-map" viewBox="0 0 1000 520" role="img" aria-label="Animated world map">
                      <path
                        className="global-map__land"
                        d="M116 190l58-42 82 18 26 57-42 56-92-10-52-42zM306 148l103-54 97 22 34 69-71 74-112-9-60-49zM524 154l78-60 92 24 46 63-44 78-99 8-74-44zM714 200l76-36 96 28 36 68-38 66-96 15-68-55zM194 320l91-24 65 45-16 70-78 29-77-44zM565 302l75-21 58 46-21 80-84 18-51-58zM778 360l91-20 60 48-31 70-86 24-66-47z"
                      />
                      <path className="global-map__route global-map__route--one" d="M500 260 C410 150, 260 145, 210 205" />
                      <path className="global-map__route global-map__route--two" d="M500 260 C555 155, 675 170, 760 245" />
                      <path className="global-map__route global-map__route--three" d="M500 260 C590 300, 710 334, 824 392" />
                      <path className="global-map__route global-map__route--four" d="M500 260 C470 188, 510 156, 550 190" />
                      <path className="global-map__route global-map__route--five" d="M500 260 C420 290, 310 300, 225 315" />

                      {globalCountries.map((country, index) => (
                        <g key={country.name} className="global-map__marker">
                          <title>{country.name}</title>
                          <circle
                            className="global-map__pulse"
                            cx={country.x * 10}
                            cy={country.y * 5.2}
                            r="13"
                            style={{ animationDelay: `${index * 0.16}s` }}
                          />
                          <circle
                            className="global-map__pin"
                            cx={country.x * 10}
                            cy={country.y * 5.2}
                            r="5"
                          />
                        </g>
                      ))}
                    </svg>
                  </div>
                </div>

                <div className="global-presence__countries" aria-label="Highlighted Countries">
                  {globalCountries.map((country) => (
                    <span key={country.name}>⌖ {country.name}</span>
                  ))}
                </div>
              </div>
            </section>

            {/* ===== CINEMATIC MP4 (as a panel) ===== */}
            <section className="panel fade-up" aria-label="Cinematic Feature Panel">
              <div className="panel-head">
                <h2 className="panel-h2">Cinematic Feature</h2>
                <p className="panel-lead">A short visual moodboard of craft, discipline, and precision.</p>
              </div>

              <div className="panel-body">
                <div className="cinema-frame glass">
                  <video
                    className="cinema-video"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    poster="/cinema-poster.png"
                  >
                    <source src="/cinema.mp4" type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>

                  <div className="cinema-overlay" aria-hidden="true" />
                  <div className="cinema-vignette" aria-hidden="true" />
                </div>
              </div>
            </section>

            {/* ===== ROLE PANELS (dashboard style) ===== */}
            <section className="panel fade-up" aria-label="Roles Panel">
              <div className="panel-head">
                <h2 className="panel-h2">Roles & Focus</h2>
                <p className="panel-lead">Operational leadership, creative execution, and modern digital craft.</p>
              </div>

              <div className="panel-body">
                <div className="role-grid">
                  <article className="role-card fade-right">
                    <h3 className="panel-h3">As a General Manager</h3>
                    <p>
                      Beyond the kitchen, Chef Alex excels as a strategic business leader. He has managed multi-brand
                      operations with over 150 employees, establishing systems that drive efficiency and growth.
                    </p>
                    <p>
                      His leadership balances creativity and structure, enabling smooth coordination across departments—
                      from innovation to expansion.
                    </p>
                    <p>
                      For Chef Alex, excellence in management comes from the same discipline as cooking:{' '}
                      <strong>precision, structure, and vision.</strong>
                    </p>
                  </article>

                  <article className="role-card fade-left">
                    <h3 className="panel-h3">As a Mixologist</h3>
                    <p>
                      Chef Alex’s passion for the culinary arts extends to mixology. His cocktails reflect his cuisine—
                      infusions of technique, story, and balance. Each drink captures a narrative within the glass.
                    </p>
                    <Image
                      src="/about-mixology.png"
                      alt="Mixology by Chef Alex"
                      width={900}
                      height={600}
                      className="role-image"
                    />
                  </article>

                  <article className="role-card fade-right">
                    <h3 className="panel-h3">Beyond the Kitchen</h3>
                    <p>
                      Outside of his culinary and managerial pursuits, Chef Alex is also a website designer and data
                      analyst, driven by curiosity and creativity and analytics.
                    </p>
                    <p>
                      He is the Founder and President of <strong>Gastronomist International</strong>, a global
                      organization that supports and celebrates chefs worldwide, fostering collaboration and passion
                      for modern gastronomy.
                    </p>
                    <p>
                      Visit{' '}
                      <a href="https://www.gastronomistinternational.com" target="_blank" rel="noreferrer">
                        www.gastronomistinternational.com
                      </a>{' '}
                      to learn more.
                    </p>
                  </article>

                  <article className="role-card fade-left">
                    <h3 className="panel-h3">Portrait</h3>
                    <Image
                      src="/about-digital.png"
                      alt="Chef Alex Digital Work"
                      width={900}
                      height={900}
                      className="role-image"
                    />
                  </article>
                </div>
              </div>
            </section>

            {/* ===== GALLERY (panel) ===== */}
            <section className="panel fade-up" id="gallery" aria-label="Gallery Panel">
              <div className="panel-head">
                <h2 className="panel-h2">Gallery</h2>
                <p className="panel-lead">A curated visual selection across cuisine, craft, and detail.</p>
              </div>

              <div className="panel-body">
                <Swiper
                  modules={[Autoplay, Pagination]}
                  spaceBetween={20}
                  pagination={{ clickable: true }}
                  autoplay={{ delay: 2500, disableOnInteraction: false }}
                  breakpoints={{
                    320: { slidesPerView: 2 },
                    768: { slidesPerView: 3 },
                    1024: { slidesPerView: 6 },
                  }}
                  style={{ paddingBottom: '2rem' }}
                >
                  {['/g1-v2.png', '/g2-v2.png', '/g3-v2.png', '/g4-v2.png', '/g5-v2.png', '/g6-v2.png'].map((src, i) => (
                    <SwiperSlide key={i}>
                      <ImageCard src={src} alt={`Gallery image ${i + 1}`} />
                    </SwiperSlide>
                  ))}
                </Swiper>
              </div>
            </section>
          </div>

          {/* =========================
              RIGHT: RAIL WIDGETS
             ========================= */}
          <aside className="dash-rail" aria-label="Right Rail">
            {/* Services widget */}
            <section className="panel panel-widget fade-up" aria-label="Services Widget">
              <div className="panel-head">
                <h2 className="panel-h2">What I Can Do</h2>
                <p className="panel-lead">Chef-driven execution + modern systems thinking.</p>
              </div>

              <div className="panel-body">
                <ul className="widget-list">
                  <li className="widget-item">
                    <span className="widget-title">Culinary Leadership</span>
                    <span className="widget-meta">Operations • Training • Standards</span>
                  </li>
                  <li className="widget-item">
                    <span className="widget-title">Concept & Menu Development</span>
                    <span className="widget-meta">Modern gastronomy • Luxury dining</span>
                  </li>
                  <li className="widget-item">
                    <span className="widget-title">Hospitality Systems</span>
                    <span className="widget-meta">Process • Control • Performance</span>
                  </li>
                  <li className="widget-item">
                    <span className="widget-title">Digital Design & Analytics</span>
                    <span className="widget-meta">UI • Data • Full-stack builds</span>
                  </li>
                </ul>
              </div>
            </section>

            {/* Mini portfolio preview */}
            <section className="panel panel-widget fade-up" aria-label="Portfolio Preview Widget">
              <div className="panel-head">
                <h2 className="panel-h2">Quick Preview</h2>
                <p className="panel-lead">A compact snapshot from the gallery.</p>
              </div>

              <div className="panel-body">
                <div className="rail-gallery">
                  {['/g1-v2.png', '/g2-v2.png', '/g3-v2.png', '/g4-v2.png'].map((src, i) => (
                    <div key={i} className="rail-thumb">
                      <Image src={src} alt={`Preview ${i + 1}`} fill />
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Testimonial widget */}
            <section className="panel panel-widget fade-up" aria-label="Testimonial Widget">
              <div className="panel-head">
                <h2 className="panel-h2">Testimonial</h2>
                <p className="panel-lead">A short signal of trust and consistency.</p>
              </div>

              <div className="panel-body">
                <blockquote className="quote">
                  “Precision, calm leadership, and a modern standard of execution. Every service runs like a system —
                  without losing soul.”
                </blockquote>
                <div className="quote-by">— Hospitality Partner</div>
              </div>
            </section>

            {/* CTA widget */}
            <section className="panel panel-widget fade-up" aria-label="CTA Widget">
              <div className="panel-head">
                <h2 className="panel-h2">Connect</h2>
                <p className="panel-lead">Select the destination.</p>
              </div>

              <div className="panel-body">
                <div className="rail-ctas">
                  <a className="btn btn--primary" href="/blog">
                    Culinary Journal →
                  </a>
                  <a className="btn btn--ghost" href="https://www.theglobeasia.com" target="_blank" rel="noreferrer">
                    The Globe Asia →
                  </a>
                  <a
                    className="btn btn--ghost"
                    href="https://www.gastronomistinternational.com"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Gastronomist International →
                  </a>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </section>

      <style jsx>{`
        .global-presence {
          background:
            radial-gradient(circle at 20% 0%, rgba(240, 185, 74, 0.11), transparent 38%),
            radial-gradient(circle at 85% 20%, rgba(255, 200, 90, 0.12), transparent 34%),
            #171d1f;
          border-color: rgba(185, 130, 35, 0.45);
          color: #f5f0e6;
          overflow: hidden;
        }

        .global-presence :global(.panel-h2),
        .global-presence :global(.panel-h3) {
          color: #f5f0e6;
        }

        .global-presence :global(.panel-lead) {
          color: #c9bfae;
        }

        .global-presence__shell {
          display: grid;
          grid-template-columns: 0.42fr 0.58fr;
          gap: 18px;
          align-items: stretch;
        }

        .global-presence__copy {
          border-radius: 18px;
          border: 1px solid rgba(185, 130, 35, 0.3);
          background: rgba(37, 43, 45, 0.72);
          padding: 18px;
        }

        .global-presence__kicker {
          margin: 0 0 8px;
          color: #f0b94a;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.16em;
          text-transform: uppercase;
        }

        .global-presence__title {
          margin: 0 0 10px;
          color: #f5f0e6;
          font-size: clamp(20px, 2vw, 28px);
          line-height: 1.08;
        }

        .global-presence__text {
          margin: 0;
          color: #c9bfae;
          line-height: 1.7;
          font-size: 14px;
        }

        .global-presence__stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
          margin-top: 16px;
        }

        .global-presence__stats div {
          border-radius: 14px;
          border: 1px solid rgba(185, 130, 35, 0.28);
          background: rgba(11, 15, 16, 0.58);
          padding: 12px;
        }

        .global-presence__stats strong {
          display: block;
          color: #f0b94a;
          font-size: 18px;
          line-height: 1;
        }

        .global-presence__stats span {
          display: block;
          margin-top: 5px;
          color: #c9bfae;
          font-size: 11px;
        }

        .global-presence__map {
          min-height: 330px;
          position: relative;
          border-radius: 18px;
          border: 1px solid rgba(185, 130, 35, 0.3);
          background:
            radial-gradient(circle at 50% 50%, rgba(255, 200, 90, 0.1), transparent 35%),
            #0b0f10;
          overflow: hidden;
        }

        .global-presence__grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(214, 161, 58, 0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(214, 161, 58, 0.06) 1px, transparent 1px);
          background-size: 28px 28px;
          mask-image: radial-gradient(circle, #000 20%, transparent 80%);
          animation: globalDrift 16s linear infinite;
        }

        .global-map {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          padding: 18px;
        }

        .global-map__land {
          fill: rgba(37, 43, 45, 0.96);
          stroke: rgba(185, 130, 35, 0.55);
          stroke-width: 1.3;
        }

        .global-map__route {
          fill: none;
          stroke: #d6a13a;
          stroke-width: 1.5;
          stroke-dasharray: 8;
          opacity: 0.74;
          filter: drop-shadow(0 0 8px #ffc85a);
          animation: globalDash 4s linear infinite;
        }

        .global-map__route--two {
          animation-delay: 0.4s;
        }

        .global-map__route--three {
          animation-delay: 0.8s;
        }

        .global-map__route--four {
          animation-delay: 1.2s;
        }

        .global-map__route--five {
          animation-delay: 1.6s;
        }

        .global-map__pin {
          fill: #f0b94a;
          filter: drop-shadow(0 0 12px #ffc85a);
        }

        .global-map__pulse {
          fill: rgba(255, 200, 90, 0.22);
          transform-box: fill-box;
          transform-origin: center;
          animation: globalPulse 2.4s ease-in-out infinite;
        }

        .global-presence__countries {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 8px;
          margin-top: 12px;
        }

        .global-presence__countries span {
          border-radius: 999px;
          border: 1px solid rgba(185, 130, 35, 0.28);
          background: rgba(37, 43, 45, 0.7);
          color: #c9bfae;
          padding: 9px 10px;
          font-size: 12px;
          white-space: nowrap;
        }

        @keyframes globalPulse {
          0%,
          100% {
            transform: scale(0.65);
            opacity: 0.5;
          }
          50% {
            transform: scale(1.85);
            opacity: 0;
          }
        }

        @keyframes globalDash {
          to {
            stroke-dashoffset: -80;
          }
        }

        @keyframes globalDrift {
          to {
            transform: translate3d(-28px, -28px, 0);
          }
        }

        @media (max-width: 860px) {
          .global-presence__shell {
            grid-template-columns: 1fr;
          }

          .global-presence__map {
            min-height: 300px;
          }

          .global-presence__countries {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 520px) {
          .global-presence__stats,
          .global-presence__countries {
            grid-template-columns: 1fr;
          }

          .global-presence__map {
            min-height: 250px;
          }
        }
      `}</style>
    </main>
  );
}