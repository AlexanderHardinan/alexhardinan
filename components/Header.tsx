// components/Header.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

function IconHome() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3 2.5 11.1l1.3 1.5L5 11.6V21h6v-6h2v6h6v-9.4l1.2 1 1.3-1.5L12 3z" />
    </svg>
  );
}

function IconCraft() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 2h10v2H7V2zm-3 6h16l-1.5 14h-13L4 8zm5 3v8h2v-8H9zm4 0v8h2v-8h-2z" />
    </svg>
  );
}

function IconLearn() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3 1 9l11 6 9-4.9V17h2V9L12 3zm-7.2 7L12 6.2 19.2 10 12 13.8 4.8 10zM6 12.6V17c0 2.2 3.1 4 6 4s6-1.8 6-4v-4.4l-6 3.2-6-3.2z" />
    </svg>
  );
}

function IconShop() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 7V6a5 5 0 0 1 10 0v1h3v14H4V7h3zm2 0h6V6a3 3 0 0 0-6 0v1zm-3 2v10h16V9H6z" />
    </svg>
  );
}

function IconMenu() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4 6.5h16v2H4v-2zm0 4.5h16v2H4v-2zm0 4.5h16v2H4v-2z" />
    </svg>
  );
}

function IconClose() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="m6.4 5 12.6 12.6-1.4 1.4L5 6.4 6.4 5zm12.6 1.4L6.4 19 5 17.6 17.6 5 19 6.4z" />
    </svg>
  );
}

function IconDot() {
  return (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z" />
    </svg>
  );
}

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const isMyRecipeBook = pathname === '/myrecipebook' || pathname.startsWith('/myrecipebook/');

  return (
    <>
      <header className={`site-header ${isMyRecipeBook ? 'site-header--myrecipebook' : ''}`}>
        <div className="site-header__inner header-upgrade">
          <div className="header-3d-slideshow" aria-hidden="true">
            <span className="header-3d-glow header-3d-glow--one" />
            <span className="header-3d-glow header-3d-glow--two" />

            <span className="header-3d-slide header-3d-slide--one">
              <span className="header-3d-ridge" />
              <span className="header-3d-line header-3d-line--long" />
              <span className="header-3d-line header-3d-line--short" />
            </span>

            <span className="header-3d-slide header-3d-slide--two">
              <span className="header-3d-ridge" />
              <span className="header-3d-line header-3d-line--long" />
              <span className="header-3d-line header-3d-line--short" />
            </span>

            <span className="header-3d-slide header-3d-slide--three">
              <span className="header-3d-ridge" />
              <span className="header-3d-line header-3d-line--long" />
              <span className="header-3d-line header-3d-line--short" />
            </span>

            <span className="header-3d-slide header-3d-slide--four">
              <span className="header-3d-ridge" />
              <span className="header-3d-line header-3d-line--long" />
              <span className="header-3d-line header-3d-line--short" />
            </span>
          </div>

          <Link href="/" className="brand brand-upgrade" aria-label="My Profile Home">
            <span className="brand-mark">AH</span>
            <span className="brand-copy">
              <span className="brand-name">My Profile</span>
              <span className="brand-meta"></span>
            </span>
          </Link>

          <nav className="nav-desktop nav-upgrade" aria-label="Primary">
            <Link href="/" className={`nav-item nav-link-upgrade ${isActive(pathname, '/') ? 'is-active' : ''}`}>
              <span className="nav-icon">
                <IconHome />
              </span>
              <span>Home</span>
            </Link>

            <details className="nav-group">
              <summary className="nav-item nav-link-upgrade" aria-label="My Craft">
                <span className="nav-icon">
                  <IconCraft />
                </span>
                <span>My Craft</span>
                <span className="nav-arrow">▾</span>
              </summary>
              <div className="nav-submenu" role="menu" aria-label="My Craft submenu">
                <Link href="/stories-on-a-plate" role="menuitem" className={isActive(pathname, '/stories-on-a-plate') ? 'is-active' : ''}>
                  <IconDot />
                  Stories on a Plate
                </Link>
                <Link href="/in-the-glass" role="menuitem" className={isActive(pathname, '/in-the-glass') ? 'is-active' : ''}>
                  <IconDot />
                  In the Glass
                </Link>
              </div>
            </details>

            <details className="nav-group">
              <summary className="nav-item nav-link-upgrade" aria-label="Learn More">
                <span className="nav-icon">
                  <IconLearn />
                </span>
                <span>Learn More</span>
                <span className="nav-arrow">▾</span>
              </summary>
              <div className="nav-submenu" role="menu" aria-label="Learn More submenu">
                <Link href="/press-release" role="menuitem" className={isActive(pathname, '/press-release') ? 'is-active' : ''}>
                  <IconDot />
                  Press Release
                </Link>
                <Link href="/food-ethos" role="menuitem" className={isActive(pathname, '/food-ethos') ? 'is-active' : ''}>
                  <IconDot />
                  Food Ethos
                </Link>
                <Link href="/off-duty" role="menuitem" className={isActive(pathname, '/off-duty') ? 'is-active' : ''}>
                  <IconDot />
                  Off Duty
                </Link>
                <Link href="/myrecipebook" role="menuitem" className={isActive(pathname, '/myrecipebook') ? 'is-active' : ''}>
                  <IconDot />
                  My Recipe Book
                </Link>
              </div>
            </details>

            <Link href="/shop" className={`nav-item nav-link-upgrade ${isActive(pathname, '/shop') ? 'is-active' : ''}`}>
              <span className="nav-icon">
                <IconShop />
              </span>
              <span>Shop</span>
            </Link>
          </nav>

          <div className="header-actions header-actions-upgrade">
            <button className="btn nav-toggle nav-toggle-upgrade" onClick={() => setOpen(true)} aria-label="Open menu">
              <IconMenu />
              <span>Menu</span>
            </button>
          </div>
        </div>
      </header>

      <aside
        className={`sidebar sidebar-upgrade ${open ? 'open' : ''} ${isMyRecipeBook ? 'sidebar--myrecipebook' : ''}`}
        role="dialog"
        aria-label="Menu"
        aria-modal="true"
        onClick={() => setOpen(false)}
      >
        <div className="sidebar-panel" onClick={(e) => e.stopPropagation()}>
          <header className="sidebar-head">
            <Link href="/" className="sidebar-brand" onClick={() => setOpen(false)} aria-label="My Profile Home">
              <span className="brand-mark">AH</span>
              <span>
                <strong>My Profile</strong>
                <small></small>
              </span>
            </Link>

            <button className="sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu">
              <IconClose />
            </button>
          </header>

          <nav className="mobile-nav" aria-label="Mobile Primary">
            <Link href="/" onClick={() => setOpen(false)} className={`mobile-link ${isActive(pathname, '/') ? 'is-active' : ''}`}>
              <span className="mobile-icon">
                <IconHome />
              </span>
              <span>Home</span>
            </Link>

            <details className="mobile-group">
              <summary className="mobile-summary" aria-label="My Craft mobile menu">
                <span>
                  <span className="mobile-icon">
                    <IconCraft />
                  </span>
                  <span>My Craft</span>
                </span>
                <span aria-hidden="true" className="chev">
                  ▾
                </span>
              </summary>
              <div className="mobile-sub">
                <Link href="/stories-on-a-plate" onClick={() => setOpen(false)} className={isActive(pathname, '/stories-on-a-plate') ? 'is-active' : ''}>
                  Stories on a Plate
                </Link>
                <Link href="/in-the-glass" onClick={() => setOpen(false)} className={isActive(pathname, '/in-the-glass') ? 'is-active' : ''}>
                  In the Glass
                </Link>
              </div>
            </details>

            <details className="mobile-group">
              <summary className="mobile-summary" aria-label="Learn More mobile menu">
                <span>
                  <span className="mobile-icon">
                    <IconLearn />
                  </span>
                  <span>Learn More</span>
                </span>
                <span aria-hidden="true" className="chev">
                  ▾
                </span>
              </summary>
              <div className="mobile-sub">
                <Link href="/press-release" onClick={() => setOpen(false)} className={isActive(pathname, '/press-release') ? 'is-active' : ''}>
                  Press Release
                </Link>
                <Link href="/food-ethos" onClick={() => setOpen(false)} className={isActive(pathname, '/food-ethos') ? 'is-active' : ''}>
                  Food Ethos
                </Link>
                <Link href="/off-duty" onClick={() => setOpen(false)} className={isActive(pathname, '/off-duty') ? 'is-active' : ''}>
                  Off Duty
                </Link>
                <Link href="/myrecipebook" onClick={() => setOpen(false)} className={isActive(pathname, '/myrecipebook') ? 'is-active' : ''}>
                  My Recipe Book
                </Link>
              </div>
            </details>

            <Link href="/shop" onClick={() => setOpen(false)} className={`mobile-link ${isActive(pathname, '/shop') ? 'is-active' : ''}`}>
              <span className="mobile-icon">
                <IconShop />
              </span>
              <span>Shop</span>
            </Link>
          </nav>

          <div className="sidebar-bottom">
            <button className="btn sidebar-bottom-close" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </div>
      </aside>

      <style jsx>{`
        .header-upgrade {
          position: relative;
          isolation: isolate;
          perspective: 980px;
          transform-style: preserve-3d;
        }

        .header-3d-slideshow {
          position: absolute;
          inset: -8px;
          z-index: 0;
          pointer-events: none;
          overflow: hidden;
          border-radius: 999px;
          transform-style: preserve-3d;
          background:
            radial-gradient(circle at 14% 30%, rgba(240, 185, 74, 0.18), transparent 34%),
            radial-gradient(circle at 86% 24%, rgba(155, 106, 32, 0.12), transparent 32%),
            linear-gradient(135deg, rgba(255, 255, 255, 0.56), rgba(255, 250, 240, 0.28));
        }

        .header-3d-slideshow::before {
          content: '';
          position: absolute;
          inset: 0;
          background:
            linear-gradient(115deg, transparent 0%, rgba(255, 255, 255, 0.38) 34%, transparent 58%),
            linear-gradient(180deg, rgba(255, 255, 255, 0.28), transparent);
          opacity: 0.75;
          animation: headerSheen 8s ease-in-out infinite;
        }

        .header-3d-slideshow::after {
          content: '';
          position: absolute;
          inset: 1px;
          border-radius: inherit;
          border: 1px solid rgba(214, 161, 58, 0.12);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.38),
            inset 0 -20px 60px rgba(214, 161, 58, 0.08);
        }

        .header-3d-glow {
          position: absolute;
          width: 180px;
          height: 180px;
          border-radius: 999px;
          filter: blur(28px);
          opacity: 0.34;
          transform: translateZ(-80px);
          animation: headerGlowFloat 12s ease-in-out infinite;
        }

        .header-3d-glow--one {
          left: 7%;
          top: -74px;
          background: rgba(240, 185, 74, 0.72);
        }

        .header-3d-glow--two {
          right: 8%;
          bottom: -96px;
          background: rgba(155, 106, 32, 0.5);
          animation-delay: -5s;
        }

        .header-3d-slide {
          position: absolute;
          top: 50%;
          width: clamp(138px, 20vw, 258px);
          height: clamp(42px, 6vw, 74px);
          border-radius: 22px;
          opacity: 0;
          overflow: hidden;
          transform-style: preserve-3d;
          border: 1px solid rgba(214, 161, 58, 0.16);
          box-shadow:
            0 18px 48px rgba(11, 15, 16, 0.12),
            inset 0 1px 0 rgba(255, 255, 255, 0.54);
          background:
            linear-gradient(135deg, rgba(255, 255, 255, 0.72), rgba(255, 248, 232, 0.3)),
            linear-gradient(90deg, rgba(240, 185, 74, 0.24), rgba(155, 106, 32, 0.08));
          animation: header3dAutoSlide 18s ease-in-out infinite;
          will-change: transform, opacity;
        }

        .header-3d-slide::before {
          content: '';
          position: absolute;
          inset: 0;
          background:
            radial-gradient(circle at 18% 24%, rgba(255, 255, 255, 0.72), transparent 28%),
            linear-gradient(120deg, transparent, rgba(255, 255, 255, 0.44), transparent);
          opacity: 0.78;
        }

        .header-3d-slide::after {
          content: '';
          position: absolute;
          inset: auto 14px 10px 14px;
          height: 1px;
          border-radius: 999px;
          background: linear-gradient(90deg, transparent, rgba(155, 106, 32, 0.34), transparent);
        }

        .header-3d-slide--one {
          left: 8%;
          animation-delay: 0s;
        }

        .header-3d-slide--two {
          left: 34%;
          animation-delay: -4.5s;
          background:
            linear-gradient(135deg, rgba(255, 255, 255, 0.74), rgba(255, 250, 238, 0.32)),
            linear-gradient(90deg, rgba(214, 161, 58, 0.2), rgba(240, 185, 74, 0.1));
        }

        .header-3d-slide--three {
          right: 9%;
          animation-delay: -9s;
        }

        .header-3d-slide--four {
          right: 28%;
          animation-delay: -13.5s;
          background:
            linear-gradient(135deg, rgba(255, 255, 255, 0.7), rgba(255, 247, 226, 0.28)),
            linear-gradient(90deg, rgba(155, 106, 32, 0.1), rgba(240, 185, 74, 0.22));
        }

        .header-3d-ridge {
          position: absolute;
          left: 14px;
          top: 12px;
          width: 34px;
          height: 34px;
          border-radius: 14px;
          background:
            linear-gradient(135deg, rgba(240, 185, 74, 0.58), rgba(155, 106, 32, 0.22)),
            rgba(255, 255, 255, 0.24);
          box-shadow:
            0 12px 30px rgba(155, 106, 32, 0.16),
            inset 0 1px 0 rgba(255, 255, 255, 0.54);
          transform: translateZ(34px);
        }

        .header-3d-line {
          position: absolute;
          left: 60px;
          height: 6px;
          border-radius: 999px;
          background: linear-gradient(90deg, rgba(155, 106, 32, 0.3), rgba(240, 185, 74, 0.14));
          transform: translateZ(24px);
        }

        .header-3d-line--long {
          top: 20px;
          width: min(132px, 48%);
        }

        .header-3d-line--short {
          top: 35px;
          width: min(88px, 34%);
          opacity: 0.72;
        }

        .brand-upgrade,
        .nav-upgrade,
        .header-actions-upgrade {
          position: relative;
          z-index: 3;
        }

        .brand-upgrade {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
        }

        .brand-mark {
          width: 34px;
          height: 34px;
          border-radius: 12px;
          display: inline-grid;
          place-items: center;
          color: #171d1f;
          font-size: 12px;
          font-weight: 950;
          letter-spacing: -0.04em;
          background: linear-gradient(135deg, #f0b94a, #d6a13a);
          box-shadow: 0 12px 28px rgba(11, 15, 16, 0.16);
          border: 1px solid rgba(155, 106, 32, 0.24);
        }

        .brand-copy {
          display: grid;
          line-height: 1.05;
        }

        .brand-name {
          color: inherit;
          font-size: 13px;
          font-weight: 900;
          letter-spacing: -0.02em;
        }

        .brand-meta {
          margin-top: 3px;
          color: rgba(23, 29, 31, 0.58);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }

        .nav-upgrade {
          align-items: center;
          gap: 8px;
        }

        .nav-link-upgrade {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-height: 38px;
          padding: 0 11px;
          border-radius: 999px;
          text-decoration: none;
          color: rgba(23, 29, 31, 0.78);
          transition: transform 160ms ease, background 160ms ease, color 160ms ease, box-shadow 160ms ease;
        }

        .nav-link-upgrade:hover,
        .nav-link-upgrade.is-active,
        .nav-group[open] > .nav-link-upgrade {
          color: #171d1f;
          background: rgba(214, 161, 58, 0.12);
          box-shadow: inset 0 0 0 1px rgba(214, 161, 58, 0.18);
          transform: translateY(-1px);
        }

        .nav-link-upgrade.is-active::after {
          content: '';
          position: absolute;
          left: 18px;
          right: 18px;
          bottom: -7px;
          height: 2px;
          border-radius: 999px;
          background: linear-gradient(90deg, #9b6a20, #f0b94a);
          box-shadow: 0 0 12px rgba(255, 200, 90, 0.5);
        }

        .nav-icon {
          display: inline-flex;
          color: #9b6a20;
        }

        .nav-arrow {
          font-size: 10px;
          color: rgba(23, 29, 31, 0.5);
          transition: transform 160ms ease;
        }

        .nav-group[open] .nav-arrow {
          transform: rotate(180deg);
        }

        .nav-group {
          position: relative;
          display: inline-block;
        }

        .nav-group > summary {
          list-style: none;
          cursor: pointer;
        }

        .nav-group > summary::-webkit-details-marker {
          display: none;
        }

        .nav-submenu {
          position: absolute;
          top: calc(100% + 12px);
          left: 0;
          min-width: 238px;
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 10px;
          border-radius: 18px;
          background:
            radial-gradient(circle at top right, rgba(240, 185, 74, 0.14), transparent 36%),
            rgba(255, 255, 255, 0.94);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(214, 161, 58, 0.18);
          box-shadow: 0 22px 70px rgba(11, 15, 16, 0.18);
          z-index: 999999;
          animation: menuDrop 170ms ease both;
        }

        .nav-submenu a {
          display: flex;
          align-items: center;
          gap: 9px;
          text-decoration: none;
          white-space: nowrap;
          color: rgba(23, 29, 31, 0.72);
          font-size: 13px;
          font-weight: 800;
          padding: 10px 11px;
          border-radius: 12px;
          transition: background 160ms ease, color 160ms ease, transform 160ms ease;
        }

        .nav-submenu a:hover,
        .nav-submenu a.is-active {
          color: #171d1f;
          background: rgba(214, 161, 58, 0.13);
          transform: translateX(2px);
        }

        .header-actions-upgrade {
          align-items: center;
        }

        .nav-toggle-upgrade {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border-radius: 999px;
        }

        .sidebar-upgrade {
          background: rgba(11, 15, 16, 0.42);
          backdrop-filter: blur(10px);
        }

        .sidebar-panel {
          min-height: 100vh;
          width: min(390px, 88vw);
          margin-left: auto;
          background:
            radial-gradient(circle at top right, rgba(240, 185, 74, 0.18), transparent 30%),
            linear-gradient(145deg, rgba(255, 255, 255, 0.98), rgba(245, 240, 230, 0.94));
          box-shadow: -30px 0 90px rgba(11, 15, 16, 0.24);
          border-left: 1px solid rgba(214, 161, 58, 0.2);
          display: grid;
          grid-template-rows: auto 1fr auto;
          transform: translateX(18px);
          animation: sidebarIn 220ms ease both;
        }

        .sidebar-head {
          padding: 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          border-bottom: 1px solid rgba(214, 161, 58, 0.16);
        }

        .sidebar-brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: #171d1f;
        }

        .sidebar-brand strong {
          display: block;
          font-size: 14px;
          line-height: 1.05;
          letter-spacing: -0.02em;
        }

        .sidebar-brand small {
          display: block;
          margin-top: 3px;
          color: rgba(23, 29, 31, 0.58);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }

        .sidebar-close {
          width: 38px;
          height: 38px;
          border: 1px solid rgba(214, 161, 58, 0.18);
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.76);
          color: #171d1f;
          display: inline-grid;
          place-items: center;
          cursor: pointer;
          box-shadow: 0 12px 30px rgba(11, 15, 16, 0.1);
        }

        .mobile-nav {
          padding: 16px;
          display: grid;
          gap: 10px;
          align-content: start;
        }

        .mobile-link,
        .mobile-summary {
          min-height: 48px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 0 13px;
          border-radius: 16px;
          text-decoration: none;
          color: rgba(23, 29, 31, 0.78);
          background: rgba(255, 255, 255, 0.58);
          border: 1px solid rgba(214, 161, 58, 0.14);
          font-size: 14px;
          font-weight: 900;
          transition: background 160ms ease, color 160ms ease, transform 160ms ease;
        }

        .mobile-link:hover,
        .mobile-link.is-active,
        .mobile-summary:hover,
        .mobile-group[open] .mobile-summary {
          color: #171d1f;
          background: rgba(214, 161, 58, 0.14);
          transform: translateX(-2px);
        }

        .mobile-summary > span:first-child,
        .mobile-link {
          align-items: center;
        }

        .mobile-summary > span:first-child {
          display: inline-flex;
          gap: 10px;
        }

        .mobile-icon {
          width: 28px;
          height: 28px;
          border-radius: 10px;
          display: inline-grid;
          place-items: center;
          color: #9b6a20;
          background: rgba(240, 185, 74, 0.14);
        }

        .mobile-group > summary {
          list-style: none;
          cursor: pointer;
        }

        .mobile-group > summary::-webkit-details-marker {
          display: none;
        }

        .mobile-sub {
          margin-top: 8px;
          padding: 8px;
          display: flex;
          flex-direction: column;
          gap: 6px;
          border-radius: 16px;
          background: rgba(255, 255, 255, 0.48);
          border: 1px solid rgba(214, 161, 58, 0.12);
        }

        .mobile-sub a {
          display: block;
          text-decoration: none;
          color: rgba(23, 29, 31, 0.7);
          font-size: 13px;
          font-weight: 800;
          padding: 10px 12px;
          border-radius: 12px;
        }

        .mobile-sub a:hover,
        .mobile-sub a.is-active {
          color: #171d1f;
          background: rgba(214, 161, 58, 0.13);
        }

        .chev {
          opacity: 0.75;
          transition: transform 180ms ease;
        }

        details[open] .chev {
          transform: rotate(180deg);
        }

        .sidebar-bottom {
          padding: 16px;
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          border-top: 1px solid rgba(214, 161, 58, 0.16);
        }

        .sidebar-bottom-close {
          border-radius: 999px;
        }

        @keyframes header3dAutoSlide {
          0% {
            opacity: 0;
            transform: translate3d(-34px, -50%, -96px) rotateX(8deg) rotateY(-30deg) scale(0.82);
          }
          9% {
            opacity: 0.58;
          }
          22% {
            opacity: 0.72;
            transform: translate3d(0, -50%, 44px) rotateX(0deg) rotateY(0deg) scale(1);
          }
          36% {
            opacity: 0.22;
            transform: translate3d(38px, -50%, 116px) rotateX(-7deg) rotateY(28deg) scale(0.94);
          }
          48%,
          100% {
            opacity: 0;
            transform: translate3d(64px, -50%, -120px) rotateX(-8deg) rotateY(36deg) scale(0.78);
          }
        }

        @keyframes headerSheen {
          0%,
          100% {
            transform: translateX(-18%) skewX(-12deg);
            opacity: 0.45;
          }
          50% {
            transform: translateX(18%) skewX(-12deg);
            opacity: 0.82;
          }
        }

        @keyframes headerGlowFloat {
          0%,
          100% {
            transform: translate3d(0, 0, -90px) scale(1);
          }
          50% {
            transform: translate3d(18px, 8px, -40px) scale(1.12);
          }
        }

        @keyframes menuDrop {
          from {
            opacity: 0;
            transform: translateY(-6px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes sidebarIn {
          from {
            opacity: 0;
            transform: translateX(34px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @media (max-width: 920px) {
          .header-3d-slide--four {
            display: none;
          }

          .header-3d-slide--two {
            left: 28%;
          }

          .header-3d-slide--three {
            right: 6%;
          }
        }

        @media (max-width: 760px) {
          .header-3d-slideshow {
            inset: -6px;
            border-radius: 24px;
            opacity: 0.82;
          }

          .header-3d-slide {
            width: 148px;
            height: 42px;
            border-radius: 16px;
          }

          .header-3d-slide--one {
            left: 6%;
          }

          .header-3d-slide--two {
            left: 44%;
          }

          .header-3d-slide--three {
            display: none;
          }

          .header-3d-ridge {
            left: 10px;
            top: 10px;
            width: 22px;
            height: 22px;
            border-radius: 9px;
          }

          .header-3d-line {
            left: 42px;
            height: 5px;
          }

          .header-3d-line--long {
            top: 15px;
            width: 72px;
          }

          .header-3d-line--short {
            top: 27px;
            width: 48px;
          }

          .brand-meta {
            display: none;
          }

          .brand-mark {
            width: 32px;
            height: 32px;
          }
        }

        @media (max-width: 430px) {
          .header-3d-slide--two {
            display: none;
          }

          .header-3d-slide--one {
            left: 42%;
            width: 128px;
          }

          .header-3d-slideshow {
            opacity: 0.68;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .header-3d-slideshow::before,
          .header-3d-glow,
          .header-3d-slide {
            animation: none;
          }

          .header-3d-slide--one {
            opacity: 0.38;
            transform: translate3d(0, -50%, 0) rotateY(-10deg) scale(1);
          }

          .header-3d-slide--two,
          .header-3d-slide--three,
          .header-3d-slide--four {
            opacity: 0;
          }
        }
      `}</style>

      <style jsx global>{`
        .site-header,
        .site-header__inner,
        .nav-desktop {
          overflow: visible !important;
        }

        .site-header {
          position: relative;
          z-index: 9999;
        }

        .sidebar {
          z-index: 99999;
        }
      `}</style>
    </>
  );
}