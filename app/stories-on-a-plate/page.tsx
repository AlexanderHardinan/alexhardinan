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

  return (
    <RevealOnScroll>
      <main className="stories-page">
        <section className="stories-hero">
          <div className="stories-hero__badge">Culinary Portfolio</div>
          <h1 className="title stories-hero__title">Stories on a Plate</h1>
          <p className="subtitle stories-hero__subtitle">
            Each dish tells a story — a memory, a moment, a passion captured in flavor.
          </p>
          <div className="stories-hero__meta" aria-label="Stories overview">
            <span>{stories.length} Plates</span>
            <span>Fine Dining</span>
            <span>Modern Gastronomy</span>
          </div>
        </section>

        <section className="stories-feature">
          {stories.slice(0, 3).map((item, i) => (
            <article key={item.src} className={`featured-card featured-card--${i + 1}`}>
              <div className="featured-card__image">
                <ImageCard src={item.src} alt={`Featured story ${i + 1}`} />
              </div>
              <p className="featured-card__caption">{item.caption}</p>
            </article>
          ))}
        </section>

        <section className="stories-gallery">
          <div className="stories-gallery__head">
            <div>
              <p className="stories-gallery__kicker">Archive</p>
              <h2 className="stories-gallery__title">The Collection</h2>
            </div>
            <p className="stories-gallery__note">
              A curated visual archive of signature plates, collaborations, and culinary expressions.
            </p>
          </div>

          <div className="stories-grid">
            {stories.map((item, i) => (
              <article key={`${item.src}-${i}`} className="story-card">
                <div className="story-card__media">
                  <ImageCard src={item.src} alt={`Story ${i + 1}`} />
                </div>
                <div className="story-card__body">
                  <span className="story-card__number">{String(i + 1).padStart(2, '0')}</span>
                  <p className="story-caption">{item.caption}</p>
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
            width: min(1240px, calc(100% - 32px));
            margin: 0 auto;
            padding: 112px 0 56px;
          }

          .stories-hero {
            position: relative;
            overflow: hidden;
            text-align: center;
            margin-bottom: 22px;
            padding: clamp(34px, 6vw, 74px) 18px;
            border-radius: 30px;
            border: 1px solid rgba(214, 161, 58, 0.22);
            background:
              radial-gradient(circle at 20% 0%, rgba(240, 185, 74, 0.2), transparent 34%),
              radial-gradient(circle at 86% 18%, rgba(255, 200, 90, 0.14), transparent 30%),
              linear-gradient(145deg, rgba(255, 255, 255, 0.96), rgba(245, 240, 230, 0.76));
            box-shadow: 0 28px 80px rgba(11, 15, 16, 0.12);
          }

          .stories-hero::before {
            content: '';
            position: absolute;
            inset: -45%;
            background: conic-gradient(
              from 180deg,
              transparent,
              rgba(214, 161, 58, 0.08),
              rgba(255, 200, 90, 0.14),
              transparent,
              rgba(214, 161, 58, 0.08),
              transparent
            );
            animation: storyGlow 22s linear infinite;
            pointer-events: none;
          }

          .stories-hero__badge,
          .stories-hero__title,
          .stories-hero__subtitle,
          .stories-hero__meta {
            position: relative;
            z-index: 1;
          }

          .stories-hero__badge {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 12px;
            padding: 8px 13px;
            border-radius: 999px;
            border: 1px solid rgba(214, 161, 58, 0.24);
            background: rgba(255, 255, 255, 0.62);
            color: #9b6a20;
            font-size: 11px;
            font-weight: 900;
            letter-spacing: 0.16em;
            text-transform: uppercase;
          }

          .stories-hero__title {
            margin-bottom: 8px;
          }

          .stories-hero__subtitle {
            max-width: 680px;
            margin-inline: auto;
          }

          .stories-hero__meta {
            display: flex;
            justify-content: center;
            gap: 10px;
            flex-wrap: wrap;
            margin-top: 18px;
          }

          .stories-hero__meta span {
            padding: 9px 12px;
            border-radius: 999px;
            background: rgba(255, 255, 255, 0.62);
            border: 1px solid rgba(214, 161, 58, 0.18);
            color: rgba(23, 29, 31, 0.72);
            font-size: 12px;
            font-weight: 850;
          }

          .stories-feature {
            display: grid;
            grid-template-columns: 1.2fr 0.9fr 0.9fr;
            gap: 18px;
            margin-bottom: 22px;
          }

          .featured-card,
          .story-card,
          .stories-gallery {
            border: 1px solid rgba(214, 161, 58, 0.18);
            background: rgba(255, 255, 255, 0.78);
            box-shadow: 0 20px 60px rgba(11, 15, 16, 0.1);
            backdrop-filter: blur(12px);
          }

          .featured-card {
            overflow: hidden;
            border-radius: 26px;
            transform: translateZ(0);
            transition: transform 220ms ease, box-shadow 220ms ease, border-color 220ms ease;
          }

          .featured-card:hover {
            transform: translateY(-4px);
            border-color: rgba(214, 161, 58, 0.34);
            box-shadow: 0 30px 80px rgba(11, 15, 16, 0.16);
          }

          .featured-card__image {
            aspect-ratio: 1.08 / 1;
            overflow: hidden;
          }

          .featured-card--1 .featured-card__image {
            aspect-ratio: 1.22 / 1;
          }

          .featured-card__caption {
            margin: 0;
            padding: 16px;
            color: rgba(23, 29, 31, 0.82);
            font-size: 14px;
            line-height: 1.65;
            font-weight: 650;
          }

          .stories-gallery {
            border-radius: 30px;
            padding: clamp(16px, 3vw, 26px);
          }

          .stories-gallery__head {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            gap: 18px;
            margin-bottom: 18px;
          }

          .stories-gallery__kicker {
            margin: 0 0 6px;
            color: #9b6a20;
            font-size: 11px;
            font-weight: 900;
            letter-spacing: 0.16em;
            text-transform: uppercase;
          }

          .stories-gallery__title {
            margin: 0;
            color: #171d1f;
            font-size: clamp(28px, 3vw, 46px);
            line-height: 1.02;
            letter-spacing: -0.05em;
          }

          .stories-gallery__note {
            max-width: 420px;
            margin: 0;
            color: rgba(23, 29, 31, 0.62);
            font-size: 14px;
            line-height: 1.6;
            text-align: right;
          }

          .stories-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 18px;
          }

          .story-card {
            overflow: hidden;
            border-radius: 22px;
            transition: transform 200ms ease, box-shadow 200ms ease, border-color 200ms ease;
          }

          .story-card:hover {
            transform: translateY(-4px);
            border-color: rgba(214, 161, 58, 0.34);
            box-shadow: 0 28px 74px rgba(11, 15, 16, 0.16);
          }

          .story-card__media {
            aspect-ratio: 1 / 1;
            overflow: hidden;
          }

          .story-card__body {
            padding: 14px;
          }

          .story-card__number {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            height: 26px;
            min-width: 34px;
            margin-bottom: 9px;
            border-radius: 999px;
            background: linear-gradient(135deg, #f0b94a, #d6a13a);
            color: #171d1f;
            font-size: 11px;
            font-weight: 950;
            box-shadow: 0 10px 24px rgba(214, 161, 58, 0.22);
          }

          .story-caption {
            margin: 0;
            color: rgba(23, 29, 31, 0.78);
            font-size: 13px;
            line-height: 1.65;
            font-weight: 600;
          }

          .explore-block {
            margin-top: 22px;
            padding: 22px;
            border-radius: 26px;
            border: 1px solid rgba(214, 161, 58, 0.18);
            background:
              radial-gradient(circle at top right, rgba(240, 185, 74, 0.13), transparent 34%),
              rgba(255, 255, 255, 0.76);
            box-shadow: 0 20px 58px rgba(11, 15, 16, 0.1);
            text-align: center;
          }

          @keyframes storyGlow {
            to {
              transform: rotate(360deg);
            }
          }

          @media (max-width: 980px) {
            .stories-feature,
            .stories-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }

            .featured-card--1 {
              grid-column: span 2;
            }

            .stories-gallery__head {
              display: grid;
              align-items: start;
            }

            .stories-gallery__note {
              text-align: left;
            }
          }

          @media (max-width: 620px) {
            .stories-page {
              width: min(100% - 24px, 1240px);
              padding-top: 96px;
            }

            .stories-feature,
            .stories-grid {
              grid-template-columns: 1fr;
            }

            .featured-card--1 {
              grid-column: auto;
            }

            .stories-hero {
              border-radius: 24px;
            }

            .stories-gallery {
              border-radius: 24px;
              padding: 14px;
            }
          }
        `}</style>
      </main>
    </RevealOnScroll>
  );
}