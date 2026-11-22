'use client';

import { useState } from 'react';

type Edition = 'en' | 'mk';

const editions: Record<Edition, { label: string; url: string; title: string; read: string }> = {
  en: {
    label: 'English',
    url: '/chef-untold/en.html',
    title: 'CHEF UNTOLD — Episode 01, English Edition',
    read: 'Open full-screen reader',
  },
  mk: {
    label: 'Македонски',
    url: '/chef-untold/mk.html',
    title: 'CHEF UNTOLD — Епизода 01, македонско издание',
    read: 'Отвори го списанието',
  },
};

export default function ChefUntoldPage() {
  const [edition, setEdition] = useState<Edition>('en');
  const selected = editions[edition];

  return (
    <main className="chef-reader-page">
      <header className="reader-header">
        <div>
          <a href="/" className="reader-back">← Alexander Hardinan</a>
          <p className="reader-overline">THE HUMAN SIDE OF GASTRONOMY · ISSUE 01</p>
          <h1>CHEF <em>UNTOLD</em></h1>
          <p className="reader-subtitle">Two Roads. One Passion.</p>
          <p className="reader-credit">Written and Storied by Chef Alexander Hardinan</p>
        </div>
        <nav className="reader-languages" aria-label="Magazine language">
          <button
            type="button"
            aria-pressed={edition === 'en'}
            onClick={() => setEdition('en')}
          >
            EN
          </button>
          <button
            type="button"
            aria-pressed={edition === 'mk'}
            onClick={() => setEdition('mk')}
          >
            MK
          </button>
        </nav>
      </header>

      <section className="reader-shell" aria-label={selected.title}>
        <div className="reader-toolbar">
          <span>{selected.label} · 12 pages</span>
          <a href={selected.url} target="_blank" rel="noopener noreferrer">
            {selected.read} ↗
          </a>
        </div>
        <iframe
          key={edition}
          src={selected.url}
          title={selected.title}
          className="magazine-frame"
          loading="eager"
          allowFullScreen
        />
      </section>
      <p className="reader-hint">
        On a phone, use the full-screen reader for the most reliable page-turning experience.
        The reader also works without JavaScript for basic page navigation.
      </p>
      <style jsx>{`
        .chef-reader-page {
          min-height: 100vh;
          padding: clamp(16px, 3vw, 48px);
          color: #f8ecdf;
          background: radial-gradient(ellipse at 50% 0, #403026, #1d1718 60%, #120e11 100%);
          font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        }
        .reader-header {
          max-width: 1440px;
          margin: 0 auto 22px;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 16px;
        }
        .reader-back { display: inline-block; color: #e7be8a; font-size: 13px; text-decoration: none; margin-bottom: 24px; }
        .reader-back:hover, .reader-toolbar a:hover { text-decoration: underline; }
        .reader-overline { margin: 0 0 10px; font-size: 10px; font-weight: 700; letter-spacing: .2em; color: #cdae8f; }
        h1 { margin: 0; font: 700 clamp(40px, 6vw, 80px)/.95 Georgia, 'Times New Roman', serif; letter-spacing: -.05em; }
        h1 em { font-weight: 400; }
        .reader-subtitle { margin: 12px 0 0; font: italic clamp(19px, 2.6vw, 27px) Georgia, serif; }
        .reader-credit { color: #d6b795; margin: 12px 0 0; font: italic 14px Georgia, serif; }
        .reader-languages { display: flex; flex: 0 0 auto; gap: 5px; padding: 4px; border: 1px solid #b9987555; border-radius: 999px; }
        .reader-languages button { padding: 10px 19px; color: #f9ebda; background: transparent; border: 0; border-radius: 999px; cursor: pointer; font-weight: 700; }
        .reader-languages button[aria-pressed='true'] { color: #261a14; background: #e8bd84; }
        .reader-languages button:focus-visible, a:focus-visible { outline: 2px solid #e8bd84; outline-offset: 4px; }
        .reader-shell { max-width: 1440px; margin: 0 auto; overflow: hidden; border: 1px solid #be9c7755; border-radius: 16px; background: #191315; box-shadow: 0 15px 60px #0006; }
        .reader-toolbar { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; align-items: center; padding: 12px 17px; font-size: 12px; background: #211a1a; border-bottom: 1px solid #b998752a; }
        .reader-toolbar a { color: #e7be8a; text-decoration: none; font-weight: 700; }
        .magazine-frame { display: block; width: 100%; height: min(82vh, 940px); height: min(82dvh, 940px); border: 0; background: #221a1a; }
        .reader-hint { max-width: 1440px; margin: 14px auto 0; color: #c0ae9e; font-size: 12px; line-height: 1.6; }
        @media (max-width: 650px) {
          .chef-reader-page { padding: 12px 10px 26px; }
          .reader-header { align-items: flex-start; flex-direction: column; }
          .reader-back { margin-bottom: 17px; }
          .reader-languages { align-self: flex-start; }
          .magazine-frame { height: 72vh; height: 72dvh; }
        }
        @media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; } }
      `}</style>
    </main>
  );
}
