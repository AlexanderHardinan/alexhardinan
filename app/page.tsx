'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import Image from 'next/image';
import Bubbles from '../components/Bubbles';
import ImageCard from '../components/ImageCard';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination } from 'swiper/modules';
import CinematicUniverse from '../components/CinematicUniverse';
import 'swiper/css';
import 'swiper/css/pagination';

type RunnerState = {
  key: number;
  x: number;
  y: number;
  direction: 'forward' | 'back';
};

export default function Page() {
  const [runner, setRunner] = useState<RunnerState | null>(null);
  const navTimerRef = useRef<number | null>(null);
  const runnerTimerRef = useRef<number | null>(null);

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

    return () => {
      observer.disconnect();

      if (navTimerRef.current) {
        window.clearTimeout(navTimerRef.current);
      }

      if (runnerTimerRef.current) {
        window.clearTimeout(runnerTimerRef.current);
      }
    };
  }, []);

  const prefersReducedMotion = () => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  const showRunner = (
    element: HTMLAnchorElement,
    direction: 'forward' | 'back' = 'forward'
  ) => {
    if (prefersReducedMotion()) return;

    const rect = element.getBoundingClientRect();

    setRunner({
      key: Date.now(),
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      direction,
    });

    if (runnerTimerRef.current) {
      window.clearTimeout(runnerTimerRef.current);
    }

    runnerTimerRef.current = window.setTimeout(() => {
      setRunner(null);
    }, 920);
  };

  const handleSectionClick = (
    event: MouseEvent<HTMLAnchorElement>,
    selector: string
  ) => {
    event.preventDefault();

    const target = document.querySelector(selector);
    if (!target) return;

    target.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const handleRouteClick = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
    direction: 'forward' | 'back' = 'forward'
  ) => {
    event.preventDefault();

    if (prefersReducedMotion()) {
      window.location.href = href;
      return;
    }

    showRunner(event.currentTarget, direction);

    if (navTimerRef.current) {
      window.clearTimeout(navTimerRef.current);
    }

    navTimerRef.current = window.setTimeout(() => {
      window.location.href = href;
    }, 720);
  };

  const handleExternalClick = (event: MouseEvent<HTMLAnchorElement>) => {
    showRunner(event.currentTarget, 'forward');
  };

  return (
    <main>
      <CinematicUniverse />
      <div className="dash">
      {runner ? (
        <div
          key={runner.key}
          className="chef-runner"
          data-direction={runner.direction}
          style={{
            left: `${runner.x}px`,
            top: `${runner.y}px`,
          }}
          aria-hidden="true"
        >
          <div className="runner-person">
            <span className="runner-hat runner-hat--one" />
            <span className="runner-hat runner-hat--two" />
            <span className="runner-head" />
            <span className="runner-body" />
            <span className="runner-arm runner-arm--front" />
            <span className="runner-arm runner-arm--back" />
            <span className="runner-leg runner-leg--front" />
            <span className="runner-leg runner-leg--back" />
            <span className="runner-trail" />
          </div>
        </div>
      ) : null}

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
                  <p className="panel-kicker">
                    Multi Brand Executive Chef • Operations Leader • Full-Stack Developer
                  </p>

                  <h1 className="panel-title">
                    Alexander Hardinan
                  </h1>

                  <p className="panel-subtitle">
                    • Founder of Gastronomist International • Founder of GSupport
                    • Founder of Track Me Solutions • Business Operator
                  </p>

                  <div className="panel-actions">
                    <a
                      className="btn btn--primary"
                      href="#about"
                      onClick={(event) => handleSectionClick(event, '#about')}
                    >
                      About
                    </a>

                    <a
                      className="btn btn--ghost"
                      href="#gallery"
                      onClick={(event) => handleSectionClick(event, '#gallery')}
                    >
                      Gallery
                    </a>

                    <a
                      className="btn btn--ghost"
                      href="/blog"
                      onClick={(event) => handleRouteClick(event, '/blog')}
                    >
                      <span className="btn-label">
                        Culinary Journal
                      </span>

                      <span className="btn-arrow" aria-hidden="true">
                        →
                      </span>
                    </a>
                  </div>
                </div>

                <div className="panel-hero__portrait">
                  <div className="portrait-frame">
                    <Image
                      src="/alex_new.png"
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

            <section
              className="panel fade-up"
              id="about"
              aria-label="About Panel"
            >
              <div className="panel-head">
                <h2 className="panel-h2">
                  About Chef Alex
                </h2>

                <p className="panel-lead">
                  Executive Chef | Operations Leader | Fine Dining & Luxury Hospitality | Founder of
                  Gastronomist International | Independent Full-Stack Developer
                </p>
              </div>

              <div className="panel-body">
                <div className="panel-split">
                  <div className="panel-copy fade-right">
                    <h3 className="panel-h3">
                      As a Chef
                    </h3>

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
                      <a
                        href="https://www.theglobeasia.com"
                        target="_blank"
                        rel="noreferrer"
                      >
                        www.theglobeasia.com
                      </a>
                      .
                    </p>

                    <p>
                      Featured in MSN News among the{' '}
                      <strong>
                        Top 5 Food Experts Who Are Changing the Way We Eat.
                      </strong>{' '}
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


                  </div>
                </div>
              </div>
            </section>



            <section
              className="panel fade-up"
              aria-label="Cinematic Feature Panel"
            >
              <div className="panel-head">
                <h2 className="panel-h2">
                  Cinematic Feature
                </h2>

                <p className="panel-lead">
                  A short visual moodboard of craft, discipline, and precision.
                </p>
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
                    <source
                      src="/cinema.mp4"
                      type="video/mp4"
                    />

                    Your browser does not support the video tag.
                  </video>

                  <div
                    className="cinema-overlay"
                    aria-hidden="true"
                  />

                  <div
                    className="cinema-vignette"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </section>

            <section
              className="panel fade-up"
              aria-label="Roles Panel"
            >
              <div className="panel-head">
                <h2 className="panel-h2">
                  Roles & Focus
                </h2>

                <p className="panel-lead">
                  Operational leadership, creative execution, and modern digital craft.
                </p>
              </div>

              <div className="panel-body">
                <div className="role-grid">
                  <article className="role-card fade-right">
                    <h3 className="panel-h3">
                      As a General Manager
                    </h3>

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
                      <strong>
                        precision, structure, and vision.
                      </strong>
                    </p>
                  </article>

                  <article className="role-card fade-left">
                    <h3 className="panel-h3">
                      As a Mixologist
                    </h3>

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
                    <h3 className="panel-h3">
                      Beyond the Kitchen
                    </h3>

                    <p>
                      Outside of his culinary and managerial pursuits, Chef Alex is also a website designer and data
                      analyst, driven by curiosity and creativity in digital design and analytics.
                    </p>

                    <p>
                      He is the Founder and President of{' '}
                      <strong>
                        Gastronomist International
                      </strong>
                      , a global organization that supports and celebrates chefs worldwide, fostering collaboration and
                      passion for modern gastronomy.
                    </p>

                    <p>
                      Visit{' '}
                      <a
                        href="https://www.gastronomistinternational.com"
                        target="_blank"
                        rel="noreferrer"
                      >
                        www.gastronomistinternational.com
                      </a>{' '}
                      to learn more.
                    </p>
                  </article>

                  <article className="role-card fade-left">
                    <h3 className="panel-h3">
                      Portrait
                    </h3>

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

            <section
              className="panel fade-up chef-untold-panel"
              aria-label="CHEF UNTOLD Editorial Magazine"
            >
              <div className="panel-head">
                <h2 className="panel-h2">CHEF UNTOLD</h2>
                <p className="panel-lead">
                  An original culinary editorial magazine by Chef Alexander Hardinan.
                </p>
              </div>

              <div className="panel-body">
                <div className="chef-untold-feature">
                  <div className="chef-untold-cover">
                    <Image
                      src="/chef-untold/cover.png"
                      alt="CHEF UNTOLD Episode 01 magazine cover"
                      width={993}
                      height={1404}
                      sizes="(max-width: 640px) 70vw, 310px"
                      className="chef-untold-cover-image"
                    />
                  </div>

                  <div className="chef-untold-copy">
                    <p className="chef-untold-kicker">EPISODE 01 · THE HUMAN SIDE OF GASTRONOMY</p>
                    <h3 className="chef-untold-title">Two Roads. One Passion.</h3>
                    <p className="chef-untold-description">
                      Some chefs are given the opportunity to discover the world.
                      Others must work their way through it. Explore two extraordinary
                      paths toward culinary greatness in an interactive, illustrated magazine.
                    </p>
                    <p className="chef-untold-credit">
                      Written and Storied by Chef Alexander Hardinan
                    </p>
                    <div className="chef-untold-actions">
                      <a
                        className="btn btn--primary"
                        href="/chef-untold"
                        onClick={(event) => handleRouteClick(event, '/chef-untold')}
                      >
                        <span className="btn-label">Read the Magazine</span>
                        <span className="btn-arrow" aria-hidden="true">→</span>
                      </a>
                      <span className="chef-untold-languages">English · Македонски</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section
              className="panel fade-up"
              id="gallery"
              aria-label="Gallery Panel"
            >
              <div className="panel-head">
                <h2 className="panel-h2">
                  Gallery
                </h2>

                <p className="panel-lead">
                  A curated visual selection across cuisine, craft, and detail.
                </p>
              </div>

              <div className="panel-body">
                <Swiper
                  modules={[
                    Autoplay,
                    Pagination,
                  ]}
                  spaceBetween={20}
                  pagination={{
                    clickable: true,
                  }}
                  autoplay={{
                    delay: 2500,
                    disableOnInteraction: false,
                  }}
                  breakpoints={{
                    320: {
                      slidesPerView: 2,
                    },
                    768: {
                      slidesPerView: 3,
                    },
                    1024: {
                      slidesPerView: 6,
                    },
                  }}
                  style={{
                    paddingBottom: '2rem',
                  }}
                >
                  {[
                    '/g1-v2.png',
                    '/g2-v2.png',
                    '/g3-v2.png',
                    '/g4-v2.png',
                    '/g5-v2.png',
                    '/g6-v2.png',
                  ].map((src, i) => (
                    <SwiperSlide key={i}>
                      <ImageCard
                        src={src}
                        alt={`Gallery image ${i + 1}`}
                      />
                    </SwiperSlide>
                  ))}
                </Swiper>
              </div>
            </section>
          </div>

          <aside
            className="dash-rail"
            aria-label="Right Rail"
          >
            <section
              className="panel panel-widget fade-up"
              aria-label="Services Widget"
            >
              <div className="panel-head">
                <h2 className="panel-h2">
                  What I Can Do
                </h2>

                <p className="panel-lead">
                  Chef-driven execution + modern systems thinking.
                </p>
              </div>

              <div className="panel-body">
                <ul className="widget-list">
                  <li className="widget-item">
                    <span className="widget-title">
                      Culinary Leadership
                    </span>

                    <span className="widget-meta">
                      Operations • Training • Standards
                    </span>
                  </li>

                  <li className="widget-item">
                    <span className="widget-title">
                      Concept & Menu Development
                    </span>

                    <span className="widget-meta">
                      Modern gastronomy • Luxury dining
                    </span>
                  </li>

                  <li className="widget-item">
                    <span className="widget-title">
                      Hospitality Systems
                    </span>

                    <span className="widget-meta">
                      Process • Control • Performance
                    </span>
                  </li>

                  <li className="widget-item">
                    <span className="widget-title">
                      Digital Design & Analytics
                    </span>

                    <span className="widget-meta">
                      UI • Data • Full-stack builds
                    </span>
                  </li>
                </ul>
              </div>
            </section>

            <section
              className="panel panel-widget fade-up"
              aria-label="Portfolio Preview Widget"
            >
              <div className="panel-head">
                <h2 className="panel-h2">
                  Quick Preview
                </h2>

                <p className="panel-lead">
                  A compact snapshot from the gallery.
                </p>
              </div>

              <div className="panel-body">
                <div className="rail-gallery">
                  {[
                    '/g1-v2.png',
                    '/g2-v2.png',
                    '/g3-v2.png',
                    '/g4-v2.png',
                  ].map((src, i) => (
                    <div
                      key={i}
                      className="rail-thumb"
                    >
                      <Image
                        src={src}
                        alt={`Preview ${i + 1}`}
                        fill
                      />
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section
              className="panel panel-widget fade-up"
              aria-label="Testimonial Widget"
            >
              <div className="panel-head">
                <h2 className="panel-h2">
                  Testimonial
                </h2>

                <p className="panel-lead">
                  A short signal of trust and consistency.
                </p>
              </div>

              <div className="panel-body">
                <blockquote className="quote">
                  “Precision, calm leadership, and a modern standard of execution. Every service runs like a system —
                  without losing soul.”
                </blockquote>

                <div className="quote-by">
                  — Hospitality Partner
                </div>
              </div>
            </section>

            <section
              className="panel panel-widget fade-up"
              aria-label="CTA Widget"
            >
              <div className="panel-head">
                <h2 className="panel-h2">
                  Connect
                </h2>

                <p className="panel-lead">
                  Select the destination.
                </p>
              </div>

              <div className="panel-body">
                <div className="rail-ctas">
                  <a
                    className="btn btn--primary"
                    href="/blog"
                    onClick={(event) =>
                      handleRouteClick(
                        event,
                        '/blog'
                      )
                    }
                  >
                    <span className="btn-label">
                      Culinary Journal
                    </span>

                    <span
                      className="btn-arrow"
                      aria-hidden="true"
                    >
                      →
                    </span>
                  </a>

                  <a
                    className="btn btn--ghost"
                    href="https://www.theglobeasia.com"
                    target="_blank"
                    rel="noreferrer"
                    onClick={handleExternalClick}
                  >
                    <span className="btn-label">
                      The Globe Asia
                    </span>

                    <span
                      className="btn-arrow"
                      aria-hidden="true"
                    >
                      →
                    </span>
                  </a>

                  <a
                    className="btn btn--ghost"
                    href="https://www.gastronomistinternational.com"
                    target="_blank"
                    rel="noreferrer"
                    onClick={handleExternalClick}
                  >
                    <span className="btn-label">
                      Gastronomist International
                    </span>

                    <span
                      className="btn-arrow"
                      aria-hidden="true"
                    >
                      →
                    </span>
                  </a>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </section>

      <style jsx>{`
        .btn {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          transform: translate3d(0, 0, 0);
          transition:
            transform 180ms ease,
            box-shadow 180ms ease,
            filter 180ms ease;
          -webkit-tap-highlight-color: transparent;
        }

        .btn::before {
          content: '';
          position: absolute;
          top: -40%;
          bottom: -40%;
          left: -70%;
          width: 54%;
          z-index: 0;
          background: linear-gradient(
            115deg,
            transparent,
            rgba(255, 255, 255, 0.48),
            transparent
          );
          transform: translateX(-120%) rotate(10deg);
          opacity: 0;
          pointer-events: none;
        }

        .btn:hover {
          transform: translate3d(0, -2px, 0);
          filter: saturate(1.08);
        }

        .btn:hover::before {
          opacity: 1;
          animation: buttonSweep 760ms ease forwards;
        }

        .btn:active {
          transform: translate3d(0, 0, 0) scale(0.965);
        }

        .btn:focus-visible {
          outline: 3px solid rgba(214, 161, 58, 0.38);
          outline-offset: 4px;
        }

        .btn-label,
        .btn-arrow {
          position: relative;
          z-index: 1;
        }

        .btn-arrow {
          display: inline-block;
          margin-left: 6px;
          transition: transform 180ms ease;
        }

        .btn:hover .btn-arrow {
          transform: translateX(5px);
        }

        .btn--primary:hover {
          box-shadow:
            0 14px 34px rgba(214, 161, 58, 0.28),
            0 4px 14px rgba(11, 15, 16, 0.12);
        }

        .btn--ghost:hover {
          box-shadow:
            0 12px 30px rgba(11, 15, 16, 0.1),
            inset 0 0 0 1px rgba(214, 161, 58, 0.18);
        }

        .chef-runner {
          position: fixed;
          width: 62px;
          height: 46px;
          z-index: 2147483647;
          pointer-events: none;
          transform: translate(-50%, -50%);
          animation:
            runnerMoveForward
            900ms
            cubic-bezier(
              0.22,
              1,
              0.36,
              1
            )
            forwards;
        }

        .chef-runner[data-direction='back'] {
          animation-name: runnerMoveBack;
        }

        .runner-person {
          position: relative;
          width: 62px;
          height: 46px;
          transform-origin: center;
          animation:
            runnerBounce
            280ms
            ease-in-out
            infinite;
          filter:
            drop-shadow(
              0
              10px
              14px
              rgba(
                11,
                15,
                16,
                0.22
              )
            );
        }

        .runner-hat--one {
          position: absolute;
          left: 21px;
          top: 0;
          width: 17px;
          height: 12px;
          border-radius:
            999px
            999px
            6px
            6px;
          background: #ffffff;
          box-shadow:
            -7px 4px 0 #ffffff,
            7px 4px 0 #ffffff;
          z-index: 3;
        }

        .runner-hat--two {
          position: absolute;
          left: 18px;
          top: 10px;
          width: 25px;
          height: 6px;
          border-radius: 999px;
          background: #ffffff;
          z-index: 4;
        }

        .runner-head {
          position: absolute;
          left: 22px;
          top: 13px;
          width: 16px;
          height: 16px;
          border-radius: 999px;
          background: #d8a169;
          box-shadow:
            inset
            -3px
            -2px
            0
            rgba(
              83,
              48,
              22,
              0.12
            );
          z-index: 2;
        }

        .runner-body {
          position: absolute;
          left: 24px;
          top: 27px;
          width: 16px;
          height: 16px;
          border-radius:
            8px
            8px
            6px
            6px;
          background:
            linear-gradient(
              145deg,
              #111827,
              #2a2f33
            );
          z-index: 2;
        }

        .runner-arm,
        .runner-leg {
          position: absolute;
          width: 18px;
          height: 4px;
          border-radius: 999px;
          background: #111827;
          transform-origin: 2px 2px;
          z-index: 1;
        }

        .runner-arm--front {
          left: 34px;
          top: 30px;
          animation:
            runnerArmFront
            280ms
            ease-in-out
            infinite;
        }

        .runner-arm--back {
          left: 16px;
          top: 30px;
          animation:
            runnerArmBack
            280ms
            ease-in-out
            infinite;
        }

        .runner-leg--front {
          left: 34px;
          top: 42px;
          background: #20272b;
          animation:
            runnerLegFront
            280ms
            ease-in-out
            infinite;
        }

        .runner-leg--back {
          left: 17px;
          top: 42px;
          background: #20272b;
          animation:
            runnerLegBack
            280ms
            ease-in-out
            infinite;
        }

        .runner-trail {
          position: absolute;
          left: -4px;
          top: 31px;
          width: 18px;
          height: 4px;
          border-radius: 999px;
          background:
            linear-gradient(
              90deg,
              transparent,
              rgba(
                214,
                161,
                58,
                0.55
              )
            );
          animation:
            runnerTrail
            280ms
            ease-in-out
            infinite;
        }

        .chef-runner[data-direction='back']
          .runner-person {
          transform: scaleX(-1);
        }

        @keyframes buttonSweep {
          from {
            transform:
              translateX(-120%)
              rotate(10deg);
          }

          to {
            transform:
              translateX(430%)
              rotate(10deg);
          }
        }

        @keyframes runnerMoveForward {
          0% {
            opacity: 0;
            transform:
              translate(-50%, -50%)
              translateX(-10px)
              scale(0.84);
          }

          16% {
            opacity: 1;
          }

          78% {
            opacity: 1;
            transform:
              translate(-50%, -50%)
              translateX(92px)
              scale(1);
          }

          100% {
            opacity: 0;
            transform:
              translate(-50%, -50%)
              translateX(132px)
              scale(0.9);
          }
        }

        @keyframes runnerMoveBack {
          0% {
            opacity: 0;
            transform:
              translate(-50%, -50%)
              translateX(10px)
              scale(0.84);
          }

          16% {
            opacity: 1;
          }

          78% {
            opacity: 1;
            transform:
              translate(-50%, -50%)
              translateX(-92px)
              scale(1);
          }

          100% {
            opacity: 0;
            transform:
              translate(-50%, -50%)
              translateX(-132px)
              scale(0.9);
          }
        }

        @keyframes runnerBounce {
          0%,
          100% {
            translate: 0 0;
          }

          50% {
            translate: 0 -3px;
          }
        }

        @keyframes runnerArmFront {
          0%,
          100% {
            transform: rotate(34deg);
          }

          50% {
            transform: rotate(-38deg);
          }
        }

        @keyframes runnerArmBack {
          0%,
          100% {
            transform: rotate(-42deg);
          }

          50% {
            transform: rotate(34deg);
          }
        }

        @keyframes runnerLegFront {
          0%,
          100% {
            transform: rotate(-35deg);
          }

          50% {
            transform: rotate(42deg);
          }
        }

        @keyframes runnerLegBack {
          0%,
          100% {
            transform: rotate(38deg);
          }

          50% {
            transform: rotate(-35deg);
          }
        }

        @keyframes runnerTrail {
          0%,
          100% {
            opacity: 0.35;
            transform: scaleX(0.7);
          }

          50% {
            opacity: 0.9;
            transform: scaleX(1.18);
          }
        }

        @media (max-width: 560px) { .chef-runner { width: 52px; height: 40px; } }
        @media (prefers-reduced-motion: reduce) {
          .btn, .btn::before, .btn-arrow, .chef-runner, .runner-person, .runner-arm, .runner-leg, .runner-trail { animation: none !important; transition: none !important; }
        }
        /* CHEF UNTOLD magazine feature: isolated from existing layout */
        .chef-untold-feature {
          display: grid;
          grid-template-columns: minmax(210px, 0.48fr) minmax(0, 1fr);
          gap: clamp(22px, 4vw, 52px);
          align-items: center;
          padding: clamp(18px, 3vw, 36px);
          border: 1px solid rgba(214, 161, 58, 0.22);
          border-radius: 22px;
          background: linear-gradient(125deg, #241c1b, #3b2b26 68%, #191718);
          color: #f7f1e7;
          overflow: hidden;
        }

        .chef-untold-cover {
          width: min(100%, 310px);
          margin: 0 auto;
          transform: rotate(-2deg);
          box-shadow: 12px 18px 35px rgba(0, 0, 0, 0.38);
          border-radius: 5px;
          overflow: hidden;
        }

        :global(.chef-untold-cover-image) {
          width: 100%;
          height: auto;
          display: block;
        }

        .chef-untold-kicker {
          margin: 0 0 12px;
          color: #e7bf8e;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.14em;
        }

        .chef-untold-title {
          margin: 0 0 16px;
          color: #fff9f1;
          font-family: Georgia, 'Times New Roman', serif;
          font-size: clamp(28px, 3.4vw, 46px);
          line-height: 1.08;
        }

        .chef-untold-description {
          margin: 0;
          color: #e6dbd0;
          font-size: 15px;
          line-height: 1.75;
          max-width: 56ch;
        }

        .chef-untold-credit {
          margin: 20px 0 0;
          font-family: Georgia, 'Times New Roman', serif;
          font-style: italic;
          font-size: 15px;
          color: #e7bf8e;
        }

        .chef-untold-actions {
          margin-top: 25px;
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
          align-items: center;
        }

        .chef-untold-languages {
          color: #ecdbc7;
          font-size: 12px;
        }

        @media (max-width: 680px) {
          .chef-untold-feature {
            grid-template-columns: 1fr;
            text-align: center;
          }
          .chef-untold-cover {
            width: min(70%, 260px);
          }
          .chef-untold-actions {
            justify-content: center;
          }
        }

      `}</style>
      </div>
    </main>
  );
}