'use client';

import ImageCard from '../../components/ImageCard';
import RevealOnScroll from '../../components/RevealOnScroll';
import Link from 'next/link';

type Story = {
  src: string;
  caption: string;
};

export default function StoriesOnAPlate() {
  const stories: Story[] = [
    { src: '/stories/rossini-nordic.png', caption: 'Nordic Rossini - a5 kagoshima tenderloin paired with cubed seared foie gras, cloudberry jus, butternut squash and edamame puree, syrah caviar, charred leek base.' },
    { src: '/stories/root-winter.png', caption: 'Winter Root Veloute - turnip and potato veloute, brown butter crumble, fresh black truffles.' },
    { src: '/stories/alaskan-crab.png', caption: 'Alaskan King Crab Leg - poached alaskan king crab, kaffir lime emulsion, white miso, kani salad.' },
    { src: '/stories/gravlax-mosaic.png', caption: 'Gravlax Mosaic - 3 days cured wild caught Norwegian salmon in green mango and dill, Norwegian brown goat cheese, poached beetroot sheet, pineapple caviar and dill mayo.' },
    { src: '/stories/chef-chef.png', caption: 'The Visionary Encounters - 2 starred Michelin Collaboration.' },
    { src: '/stories/bruschetta-pouch.png', caption: 'Amuse Bouche - a playful bruschetta on fita bread pouch, activated charcoal, tomato caviar, pineapple, onion, tomato, cilanro, basil and sprouts.' },
    { src: '/stories/bites-nordic.png', caption: 'Nordic Opening Bites - gravlax salmon, crispy salmon skin puff, mini medister.' },
    { src: '/stories/heirloom-veloute.png', caption: 'Seasonal Veloute - winter vegetables refined into a silky veloute, poached carrot with feta cheese mousse, roasted pepitas, crispy sweet basil.' },
    { src: '/stories/michelin-palate.png', caption: 'Roselle Sherbet.' },
    { src: '/stories/michelin-banner.png', caption: 'The Michelin Dinner - 12 course collaboration.' },
    { src: '/stories/closing-bites.png', caption: 'Closing Bites - irish coffee jelly, baileys cream sphere, citrus basket, lemon confit.' },
    { src: '/stories/carrot-confidential.png', caption: 'Carrot Confidential - carrot cappellini, carrot sphere, carrot caviar, carrot crème, carrot roll, carrot oil crumble, carrot jelly, carrot glaze, carrot tuile.' },
    { src: '/stories/thai-ravioli.png', caption: 'Thai Blue Crab Ravioli — inspired by seasonal ingredients in Thailand, Chef’s Table: Winter Edition III.' },
    { src: '/stories/thai-rissoto.png', caption: 'Khao Hom Mali risotto — jasmine rice reinterpretation of the classic risotto.' },
    { src: '/stories/tiramisu-sphere.png', caption: 'Tiramisu Reimagined — from classic to sphere.' },
    { src: '/stories/truffle-pasta.png', caption: 'Truffle royale pasta.' },
    { src: '/stories/vegan-tartare.png', caption: 'When vegan meets tartare.' },
    { src: '/stories/tenderloin-butternut.png', caption: 'Wagyu Tenderloin with beef jus and butternut purée.' },
    { src: '/stories/san-sebastian.png', caption: 'Basque-Style San Sebastián Cheesecake with Seasonal Berries.' },
    { src: '/stories/salmon-kal.png', caption: 'Kal-Wrapped Norwegian Salmon — dill-turmeric emulsion, mixed citrus, tapioca crisp.' },
    { src: '/stories/roselle-bonzai.png', caption: 'Roselle Sorbet Bonsai — a playful ode to nature in dessert form.' },
    { src: '/stories/riverprawn-aurora.png', caption: 'Ayutthaya River Prawn — coconut-poached with Thai herbs, lemongrass essence, mango sphere, pineapple caviar, and compressed pomelo.' },
    { src: '/stories/a5-tartare.png', caption: 'Kagoshima A5 Tartare — Himalayan salt presentation, paired with artisanal corn bread.' },
    { src: '/stories/a5-tataki.png', caption: 'Applewood-Smoked A5 Tataki — shiso wrap, yuzu truffle glaze.' },
    { src: '/stories/american-pie.png', caption: 'Vol-au-Vent of Figs and Orange Marmalade — topped with a cream-filled cocktail apple.' },
    { src: '/stories/andaman-island.png', caption: 'Andaman Island — coconut water essence, cherry mousse, fresh berries, kaffir lime cream within a fishbone tuile.' },
    { src: '/stories/applemint-granita.png', caption: 'Apple and Mint Granita — crafted as a refined interlude to refresh the palate.' },
    { src: '/stories/apple-slaw.png', caption: 'Green Apple Slaw Roll — pineapple, carrot, red cabbage with a delicate yuzu cream.' },
    { src: '/stories/beetroot-elixir.png', caption: 'Beetroot Elixir — poached root and velouté in harmonious balance.' },
    { src: '/stories/bee-tuile.png', caption: 'Chiang Mai Honey Tuile — honey caviar, beetroot and mango gels, whipped feta.' },
    { src: '/stories/berries-millefuille.png', caption: 'Berries au Rouge Mille-Feuille — layers of crisp pastry and red berry crème.' },
    { src: '/stories/chef-dessert.png', caption: 'The Chef’s Signature Dessert — a silent expression of artistry and flavor.' },
    { src: '/stories/chicken-mansaf.png', caption: 'Modern Chicken Mansaf — tender poultry, jameed yogurt essence, aromatic rice, nut medley.' },
    { src: '/stories/cold-cappellini.png', caption: 'Chilled Cappellini — akami tuna, sweet corn caviar, refined umami balance.' },
    { src: '/stories/duck-breast.png', caption: 'Sous-Vide Duck Breast at 54°C for 120 Minutes, Lychee Liqueur Reduction, Basil Oil, Roasted Pineapple, Beetroot.' },
    { src: '/stories/fig-mousse.png', caption: 'Fig Sawadee — fig mousse with chocolate soil, ganache, mango gel.' },
    { src: '/stories/fisherman-chowder.png', caption: 'Fjords Fisherman’s Chowder — Nordic soup with vegetable coulis, salmon, cod, black cod oil, ikura.' },
    { src: '/stories/foie-gras.png', caption: 'Foie Gras Deluxe — perfectly seared with Lychee and Wine Reduction.' },
    { src: '/stories/forbidden-tree.png', caption: 'A Forbidden Tree — Coconut Sablé, Citrus, Chocolate Soil, Apple Crème Diplomat.' },
    { src: '/stories/forest-dessert.png', caption: 'Chocolate Log with Seasonal Fruit Mousse — white sponge and olive oil crumble.' },
    { src: '/stories/grouper-roulade.png', caption: 'Coconut–Tamarind Grouper Roulade — sous-vide, lemon slaw, citrus finish.' },
    { src: '/stories/heirloom-gazpacho.png', caption: 'Heirloom Tomato Essence — Chiang Mai inspiration, smoked shallot, butterfly pea gelée.' },
    { src: '/stories/honey-tuile.png', caption: 'Feta and Honey Composition — mango-beet gel, lemon tuile, lemongrass aroma.' },
    { src: '/stories/isaan-wagyu.png', caption: 'Wagyu Short Rib “Isaan” — red curry glaze, baby corn, sticky rice tuile.' },
    { src: '/stories/kibbeh-deluxe.png', caption: 'Kibbeh de Luxe — Black Angus, foie gras, mint yogurt, Arabic spices.' },
    { src: '/stories/land-desertpasta.png', caption: 'The Land of Desert Pasta — dual-color mega penne, lamb sauce, feta mousse, black lemon.' },
    { src: '/stories/layered-chicken.png', caption: 'Masala Chicken and Apple Salad — berries, toasted nuts, pineapple caviar.' },
    { src: '/stories/mango-ceviche.png', caption: 'Nam Dok Mai Mango Ceviche — barramundi, coconut espuma, crispy tuile.' },
    { src: '/stories/mango-rice.png', caption: 'Mango Sticky Rice Mille-Feuille — caramelized socarrat finish.' },
    { src: '/stories/mesa-postre.png', caption: 'Mesa de Postre — tableside interactive dessert showcase.' },
    { src: '/stories/pomelo-pearl.png', caption: 'Pomelo Pearl — lemongrass granita, lime caviar, compressed pomelo.' },
    { src: '/stories/pumpkin-veloute.png', caption: 'Northern Coconut Pumpkin Velouté — coconut cream, Thai pumpkin, basil foam.' },
  ];

  const featured = stories.slice(0, 4);
  const archive = stories.slice(4);

  return (
    <RevealOnScroll>
      <main className="stories-page">
        <section className="stories-hero">
          <div className="stories-hero__glass">
            <p className="stories-hero__eyebrow">Culinary Editorial</p>
            <h1 className="stories-hero__title">
              Stories
              <span>on a Plate</span>
            </h1>
            <p className="stories-hero__subtitle">
              Each dish tells a story — a memory, a moment, a passion captured in flavor.
            </p>
          </div>
        </section>

        <section className="featured-showcase" aria-label="Featured Stories">
          <article className="hero-card hero-card--large">
            <div className="hero-card__media">
              <ImageCard src={featured[0].src} alt="Featured Story 1" />
            </div>
            <div className="caption-panel">
              <span className="caption-number">01</span>
              <p className="caption-text caption-text--large">{featured[0].caption}</p>
            </div>
          </article>

          <div className="hero-stack">
            {featured.slice(1).map((item, index) => (
              <article key={item.src} className="hero-card">
                <div className="hero-card__media">
                  <ImageCard src={item.src} alt={`Featured Story ${index + 2}`} />
                </div>
                <div className="caption-panel">
                  <span className="caption-number">{String(index + 2).padStart(2, '0')}</span>
                  <p className="caption-text">{item.caption}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="archive-board">
          <div className="archive-board__head">
            <div>
              <p className="archive-board__eyebrow">Visual Archive</p>
              <h2 className="archive-board__title">The Collection</h2>
            </div>
            <p className="archive-board__note">
              A premium image-led portfolio collection shaped as an editorial discovery board.
            </p>
          </div>

          <div className="masonry-board">
            {archive.map((item, index) => (
              <article key={`${item.src}-${index}`} className="masonry-card">
                <div className="masonry-card__media">
                  <ImageCard src={item.src} alt={`Story ${index + 5}`} />
                </div>
                <div className="caption-panel caption-panel--masonry">
                  <span className="caption-number">{String(index + 5).padStart(2, '0')}</span>
                  <p className="caption-text">{item.caption}</p>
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
            <Link className="btn btn--ghost btn--sm" href="/in-the-glass">
              In the Glass →
            </Link>
            <Link className="btn btn--ghost btn--sm" href="/food-ethos">
              Food Ethos →
            </Link>
            <Link className="btn btn--ghost btn--sm" href="/off-duty">
              Off Duty →
            </Link>
          </div>
        </section>

        <style jsx>{`
          .stories-page {
            width: min(1320px, calc(100% - 32px));
            margin: 0 auto;
            padding: 112px 0 64px;
          }

          .stories-hero {
            position: relative;
            overflow: hidden;
            min-height: clamp(320px, 42vw, 560px);
            display: grid;
            place-items: center;
            margin-bottom: 24px;
            border-radius: 36px;
            border: 1px solid rgba(214, 161, 58, 0.22);
            background:
              radial-gradient(circle at 16% 18%, rgba(240, 185, 74, 0.24), transparent 34%),
              radial-gradient(circle at 86% 26%, rgba(255, 200, 90, 0.18), transparent 30%),
              linear-gradient(135deg, rgba(255, 255, 255, 0.96), rgba(245, 240, 230, 0.8));
            box-shadow: 0 32px 90px rgba(11, 15, 16, 0.13);
          }

          .stories-hero::before {
            content: '';
            position: absolute;
            inset: 22px;
            border-radius: 30px;
            border: 1px solid rgba(214, 161, 58, 0.16);
            pointer-events: none;
          }

          .stories-hero::after {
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
            animation: storySpin 26s linear infinite;
            pointer-events: none;
          }

          .stories-hero__glass {
            position: relative;
            z-index: 1;
            width: min(960px, calc(100% - 40px));
            padding: clamp(28px, 5vw, 64px);
            border-radius: 30px;
            text-align: center;
            background: rgba(255, 255, 255, 0.56);
            border: 1px solid rgba(214, 161, 58, 0.18);
            backdrop-filter: blur(18px);
            box-shadow: 0 26px 80px rgba(11, 15, 16, 0.1);
          }

          .stories-hero__eyebrow,
          .archive-board__eyebrow {
            margin: 0 0 12px;
            color: #9b6a20;
            font-size: 11px;
            font-weight: 950;
            letter-spacing: 0.18em;
            text-transform: uppercase;
          }

          .stories-hero__title {
            margin: 0;
            color: #111;
            font-size: clamp(62px, 11vw, 148px);
            line-height: 0.78;
            letter-spacing: -0.09em;
            text-transform: uppercase;
          }

          .stories-hero__title span {
            display: block;
            margin-top: 12px;
            font-size: clamp(38px, 6vw, 92px);
            font-weight: 700;
            letter-spacing: -0.07em;
            text-transform: none;
          }

          .stories-hero__subtitle {
            max-width: 680px;
            margin: 28px auto 0;
            color: rgba(23, 29, 31, 0.68);
            font-size: clamp(15px, 1.4vw, 18px);
            line-height: 1.7;
          }

          .featured-showcase {
            display: grid;
            grid-template-columns: minmax(0, 1.42fr) minmax(300px, 0.58fr);
            gap: 24px;
            align-items: start;
            margin-bottom: 24px;
          }

          .hero-stack {
            display: grid;
            gap: 24px;
          }

          .hero-card,
          .masonry-card,
          .archive-board,
          .explore-block {
            position: relative;
            overflow: visible;
            background: rgba(255, 255, 255, 0.76);
            border: 1px solid rgba(214, 161, 58, 0.18);
            box-shadow: 0 20px 64px rgba(11, 15, 16, 0.11);
            backdrop-filter: blur(14px);
          }

          .hero-card,
          .masonry-card {
            border-radius: 30px;
            transition:
              transform 220ms ease,
              box-shadow 220ms ease,
              border-color 220ms ease;
          }

          .hero-card:hover,
          .masonry-card:hover {
            transform: translateY(-4px);
            border-color: rgba(214, 161, 58, 0.36);
            box-shadow: 0 34px 86px rgba(11, 15, 16, 0.16);
          }

          .hero-card__media,
          .masonry-card__media {
            width: 100%;
            overflow: visible;
            border-radius: 30px 30px 0 0;
            background:
              radial-gradient(circle at 20% 0%, rgba(240, 185, 74, 0.12), transparent 34%),
              rgba(245, 240, 230, 0.5);
          }

          .hero-card--large {
            border-radius: 36px;
          }

          .hero-card--large .hero-card__media {
            border-radius: 36px 36px 0 0;
          }

          .caption-panel {
            padding: clamp(16px, 2vw, 24px);
          }

          .caption-panel--masonry {
            padding: 16px;
          }

          .caption-number {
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

          .caption-text {
            margin: 0;
            color: rgba(23, 29, 31, 0.84);
            font-size: 13.5px;
            line-height: 1.72;
            font-weight: 600;
            letter-spacing: -0.005em;
            overflow: visible;
            display: block;
            white-space: normal;
          }

          .caption-text--large {
            font-size: clamp(15px, 1.4vw, 18px);
            line-height: 1.72;
          }

          .archive-board {
            border-radius: 36px;
            padding: clamp(16px, 3vw, 32px);
          }

          .archive-board__head {
            display: grid;
            grid-template-columns: minmax(0, 0.8fr) minmax(260px, 0.52fr);
            gap: 20px;
            align-items: end;
            margin-bottom: 28px;
          }

          .archive-board__title {
            margin: 0;
            color: #171d1f;
            font-size: clamp(38px, 5vw, 78px);
            line-height: 0.92;
            letter-spacing: -0.08em;
          }

          .archive-board__note {
            margin: 0;
            color: rgba(23, 29, 31, 0.62);
            font-size: 14px;
            line-height: 1.7;
            text-align: right;
          }

          .masonry-board {
            columns: 3 310px;
            column-gap: 24px;
          }

          .masonry-card {
            display: inline-block;
            width: 100%;
            margin: 0 0 24px;
            break-inside: avoid;
            page-break-inside: avoid;
          }

          :global(.hero-card__media .image-card),
          :global(.masonry-card__media .image-card) {
            border-radius: inherit;
            box-shadow: none !important;
          }

          :global(.hero-card__media img),
          :global(.masonry-card__media img) {
            width: 100% !important;
            height: auto !important;
            object-fit: contain !important;
            display: block !important;
            border-radius: inherit;
          }

          .explore-block {
            margin-top: 24px;
            padding: 26px;
            border-radius: 32px;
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

          @keyframes storySpin {
            to {
              transform: rotate(360deg);
            }
          }

          @media (max-width: 1080px) {
            .featured-showcase {
              grid-template-columns: 1fr;
            }

            .hero-stack {
              grid-template-columns: repeat(3, minmax(0, 1fr));
            }

            .archive-board__head {
              grid-template-columns: 1fr;
            }

            .archive-board__note {
              text-align: left;
            }
          }

          @media (max-width: 780px) {
            .stories-page {
              width: min(100% - 24px, 1320px);
              padding-top: 96px;
            }

            .stories-hero,
            .archive-board {
              border-radius: 26px;
            }

            .stories-hero__glass {
              border-radius: 24px;
            }

            .hero-stack {
              grid-template-columns: 1fr;
            }

            .hero-card,
            .masonry-card {
              border-radius: 24px;
            }

            .hero-card__media,
            .masonry-card__media,
            .hero-card--large .hero-card__media {
              border-radius: 24px 24px 0 0;
            }

            .masonry-board {
              columns: 1;
            }

            .caption-text,
            .caption-text--large {
              font-size: 13.5px;
              line-height: 1.72;
            }
          }
        `}</style>
      </main>
    </RevealOnScroll>
  );
}