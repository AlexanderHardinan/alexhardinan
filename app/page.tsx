'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import Bubbles from '../components/Bubbles';
import ImageCard from '../components/ImageCard';
import PerformanceWidget from '@/components/PerformanceWidget';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination } from 'swiper/modules';
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
  Line,
} from 'react-simple-maps';
import 'swiper/css';
import 'swiper/css/pagination';

const geoUrl = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

const journeyCountries = [
  {
    name: 'Thailand',
    coordinates: [100.5018, 13.7563] as [number, number],
    note: 'Pattaya, Thailand',
  },
  {
    name: 'Saudi Arabia',
    coordinates: [36.565, 28.3835] as [number, number],
    note: 'Tabuk, Saudi Arabia',
  },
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
          <div className="dash-main">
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

            <section className="panel fade-up journey-panel" aria-label="Global Culinary Journey">
              <div className="panel-head">
                <h2 className="panel-h2">Global Culinary Journey</h2>
                <p className="panel-lead">
                  A refined visual journey across places that shaped my culinary path, leadership experience,
                  and creative direction.
                </p>
              </div>

              <div className="panel-body">
                <div className="journey-shell">
                  <div className="journey-map-card fade-right" aria-label="Animated culinary geo map">
                    <div className="journey-orbit journey-orbit--one" aria-hidden="true" />
                    <div className="journey-orbit journey-orbit--two" aria-hidden="true" />

                    <ComposableMap
                      projection="geoMercator"
                      projectionConfig={{
                        scale: 126,
                        center: [42, 18],
                      }}
                      className="journey-map"
                    >
                      <Geographies geography={geoUrl}>
                        {({ geographies }) =>
                          geographies.map((geo) => {
                            const geoName = String(geo.properties.name || '');
                            const isHighlighted = journeyCountries.some((item) => item.name === geoName);

                            return (
                              <Geography
                                key={geo.rsmKey}
                                geography={geo}
                                className={isHighlighted ? 'journey-country is-highlighted' : 'journey-country'}
                              />
                            );
                          })
                        }
                      </Geographies>

                      <Line
                        from={journeyCountries[1].coordinates}
                        to={journeyCountries[0].coordinates}
                        className="journey-line"
                      />

                      {journeyCountries.map((country, index) => (
                        <Marker key={country.name} coordinates={country.coordinates}>
                          <g className="journey-marker" style={{ animationDelay: `${index * 0.25}s` }}>
                            <circle r={22} className="journey-marker-aura" />
                            <circle r={13} className="journey-marker-pulse" />
                            <circle r={5.5} className="journey-marker-dot" />
                            <text textAnchor="middle" y={-21} className="journey-marker-label">
                              {country.name}
                            </text>
                          </g>
                        </Marker>
                      ))}
                    </ComposableMap>
                  </div>

                  <div className="journey-copy fade-left">
                    <p className="journey-kicker">Editorial Map</p>
                    <h3 className="journey-title">Culinary Path Across Borders</h3>
                    <p className="journey-text">
                      From Tabuk to Pattaya, this visual piece reflects movement, discipline, inspiration,
                      and the destinations that shaped a refined hospitality journey.
                    </p>

                    <div className="journey-list">
                      {journeyCountries.map((country) => (
                        <div className="journey-item" key={country.name}>
                          <span className="journey-dot" />
                          <div>
                            <strong>{country.name}</strong>
                            <small>{country.note}</small>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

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
                      analyst, driven by curiosity and creativity in digital design and analytics.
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

          <aside className="dash-rail" aria-label="Right Rail">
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
        .journey-panel {
          overflow: hidden;
          position: relative;
        }

        .journey-shell {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(260px, 0.65fr);
          gap: 18px;
          align-items: stretch;
        }

        .journey-map-card {
          min-height: 390px;
          border-radius: 22px;
          border: 1px solid rgba(214, 161, 58, 0.24);
          background:
            radial-gradient(circle at 30% 18%, rgba(240, 185, 74, 0.16), transparent 30%),
            radial-gradient(circle at 82% 72%, rgba(255, 200, 90, 0.12), transparent 28%),
            linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(245, 240, 230, 0.74));
          box-shadow: 0 22px 60px rgba(11, 15, 16, 0.1);
          overflow: hidden;
          position: relative;
          animation: journeyCardFloat 7s ease-in-out infinite;
        }

        .journey-map-card::before {
          content: '';
          position: absolute;
          inset: -25%;
          background: conic-gradient(
            from 180deg,
            transparent,
            rgba(214, 161, 58, 0.08),
            rgba(255, 200, 90, 0.14),
            transparent,
            rgba(214, 161, 58, 0.08),
            transparent
          );
          animation: journeyGlowSpin 18s linear infinite;
          pointer-events: none;
        }

        .journey-orbit {
          position: absolute;
          border-radius: 999px;
          border: 1px solid rgba(214, 161, 58, 0.16);
          box-shadow: 0 0 24px rgba(255, 200, 90, 0.16);
          pointer-events: none;
        }

        .journey-orbit--one {
          width: 220px;
          height: 220px;
          right: -62px;
          top: -66px;
          animation: journeyOrbitOne 9s ease-in-out infinite;
        }

        .journey-orbit--two {
          width: 160px;
          height: 160px;
          left: -44px;
          bottom: -42px;
          animation: journeyOrbitTwo 8s ease-in-out infinite;
        }

        :global(.journey-map) {
          width: 100%;
          height: 100%;
          min-height: 390px;
          position: relative;
          z-index: 1;
          animation: journeyMapBreathe 9s ease-in-out infinite;
        }

        :global(.journey-country) {
          fill: rgba(37, 43, 45, 0.18);
          stroke: rgba(155, 106, 32, 0.18);
          stroke-width: 0.45;
          outline: none;
          transition: fill 180ms ease, stroke 180ms ease, filter 180ms ease;
        }

        :global(.journey-country:hover) {
          fill: rgba(214, 161, 58, 0.24);
          stroke: rgba(155, 106, 32, 0.45);
        }

        :global(.journey-country.is-highlighted) {
          fill: rgba(214, 161, 58, 0.5);
          stroke: rgba(155, 106, 32, 0.9);
          filter: drop-shadow(0 0 10px rgba(255, 200, 90, 0.45));
          animation: journeyCountryGlow 3.6s ease-in-out infinite;
        }

        :global(.journey-line) {
          stroke: #d6a13a;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-dasharray: 10 10;
          fill: none;
          animation: journeyDash 3.1s linear infinite;
          filter: drop-shadow(0 0 9px rgba(255, 200, 90, 0.7));
        }

        :global(.journey-marker) {
          animation: journeyMarkerFloat 3.8s ease-in-out infinite;
        }

        :global(.journey-marker-aura) {
          fill: rgba(255, 200, 90, 0.09);
          stroke: rgba(214, 161, 58, 0.28);
          stroke-width: 1;
          animation: journeyAura 3s ease-in-out infinite;
        }

        :global(.journey-marker-pulse) {
          fill: rgba(240, 185, 74, 0.25);
          transform-box: fill-box;
          transform-origin: center;
          animation: journeyPulse 2.2s ease-in-out infinite;
        }

        :global(.journey-marker-dot) {
          fill: #d6a13a;
          stroke: #fff;
          stroke-width: 1.5;
          filter: drop-shadow(0 0 10px rgba(255, 200, 90, 0.92));
        }

        :global(.journey-marker-label) {
          fill: #171d1f;
          font-size: 12px;
          font-weight: 800;
          paint-order: stroke;
          stroke: rgba(255, 255, 255, 0.9);
          stroke-width: 4px;
          stroke-linejoin: round;
        }

        .journey-copy {
          border-radius: 22px;
          border: 1px solid rgba(214, 161, 58, 0.22);
          background:
            radial-gradient(circle at top right, rgba(240, 185, 74, 0.12), transparent 36%),
            rgba(255, 255, 255, 0.78);
          padding: 20px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          box-shadow: 0 18px 46px rgba(11, 15, 16, 0.08);
        }

        .journey-kicker {
          margin: 0 0 8px;
          color: #9b6a20;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.16em;
          text-transform: uppercase;
        }

        .journey-title {
          margin: 0 0 10px;
          color: #171d1f;
          font-size: clamp(22px, 2.2vw, 34px);
          line-height: 1.05;
          letter-spacing: -0.04em;
        }

        .journey-text {
          margin: 0;
          color: rgba(23, 29, 31, 0.72);
          font-size: 14px;
          line-height: 1.65;
        }

        .journey-list {
          display: grid;
          gap: 10px;
          margin-top: 18px;
        }

        .journey-item {
          display: flex;
          gap: 10px;
          align-items: flex-start;
          border-radius: 16px;
          border: 1px solid rgba(214, 161, 58, 0.18);
          background: rgba(255, 255, 255, 0.62);
          padding: 12px;
        }

        .journey-dot {
          width: 10px;
          height: 10px;
          border-radius: 999px;
          margin-top: 5px;
          background: #d6a13a;
          box-shadow: 0 0 14px rgba(255, 200, 90, 0.72);
          flex: 0 0 auto;
        }

        .journey-item strong {
          display: block;
          color: #171d1f;
          font-size: 14px;
        }

        .journey-item small {
          display: block;
          color: rgba(23, 29, 31, 0.62);
          font-size: 12px;
          margin-top: 3px;
          line-height: 1.4;
        }

        @keyframes journeyPulse {
          0%,
          100% {
            transform: scale(0.72);
            opacity: 0.55;
          }
          50% {
            transform: scale(1.95);
            opacity: 0;
          }
        }

        @keyframes journeyAura {
          0%,
          100% {
            transform: scale(0.92);
            opacity: 0.58;
          }
          50% {
            transform: scale(1.18);
            opacity: 0.24;
          }
        }

        @keyframes journeyDash {
          to {
            stroke-dashoffset: -120;
          }
        }

        @keyframes journeyMarkerFloat {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-4px);
          }
        }

        @keyframes journeyCountryGlow {
          0%,
          100% {
            filter: drop-shadow(0 0 7px rgba(255, 200, 90, 0.32));
          }
          50% {
            filter: drop-shadow(0 0 15px rgba(255, 200, 90, 0.62));
          }
        }

        @keyframes journeyMapBreathe {
          0%,
          100% {
            transform: scale(1) translate3d(0, 0, 0);
          }
          50% {
            transform: scale(1.025) translate3d(-4px, -3px, 0);
          }
        }

        @keyframes journeyCardFloat {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-5px);
          }
        }

        @keyframes journeyGlowSpin {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes journeyOrbitOne {
          0%,
          100% {
            transform: translate3d(0, 0, 0) scale(1);
          }
          50% {
            transform: translate3d(-14px, 18px, 0) scale(1.08);
          }
        }

        @keyframes journeyOrbitTwo {
          0%,
          100% {
            transform: translate3d(0, 0, 0) scale(1);
          }
          50% {
            transform: translate3d(18px, -12px, 0) scale(1.08);
          }
        }

        @media (max-width: 980px) {
          .journey-shell {
            grid-template-columns: 1fr;
          }

          .journey-map-card,
          :global(.journey-map) {
            min-height: 340px;
          }
        }

        @media (max-width: 560px) {
          .journey-map-card,
          :global(.journey-map) {
            min-height: 280px;
          }

          .journey-copy {
            padding: 16px;
          }

          :global(.journey-marker-label) {
            font-size: 10px;
          }
        }
      `}</style>
    </main>
  );
}