'use client';

import ImageCard from '../../components/ImageCard';
import RevealOnScroll from '../../components/RevealOnScroll';
import Link from 'next/link';

type Drink = {
  src: string;
  caption: string;
};

export default function InTheGlass() {
  const drinks: Drink[] = [
    { src: '/glass/americano-1.png', caption: 'A refreshing blend of Campari and Martini Rosso, topped with soda water and served over ice.' },
    { src: '/glass/emerald-yakuza.png', caption: 'Savor Japan with our Emerald Yakuza cocktail, a blend of premium sake, Roku gin, wasabi, and crisp apple. Each sip balances acidity and sweetness, finishing smoothly. Paired with Wagyu A5 Kagoshima tartare bites and dramatic dry ice, it immerses you in Japanese culinary artistry.' },
    { src: '/glass/espresso-martini.png', caption: 'A sophisticated blend of Bacardi white rum and Kahlua coffee liqueur, enhanced by a bold shot of espresso and luxurious cream. Topped with a layer of milk foam, this cocktail offers a delightful mix of coffee and spirit—perfect for an indulgent pick-me-up.' },
    { src: '/glass/french-75.png', caption: 'A refreshing twist on a classic, this French 75 features smooth Italian gin, zesty lime juice, and a touch of cane syrup, all topped with sparkling wine.' },
    { src: '/glass/green-sea.png', caption: 'Dive into the refreshing Green Sea Cocktail, featuring infused Bombay gin and crisp cucumber for a cool base. Fresh basil adds aromatic complexity, while zesty lime juice balances the flavors. Garnished with cucumber and basil, it offers a perfectly balanced, invigorating experience.' },
    { src: '/glass/habibi-come-to-dubai.png', caption: 'Experience the exotic Habibi Come to Dubai cocktail, a delightful fusion of infused Absolut vodka and aromatic cinnamon. Enhanced by the sweetness of Benedictine DOM and topped with a flambé of Sambuca on lime, this drink offers a luxurious journey of spice and celebration.' },
    { src: '/glass/harvey-wallbanger.png', caption: 'A vibrant cocktail that blends smooth Grey Goose vodka, aromatic Galliano, and fresh orange juice, served over ice for a refreshing finish.' },
    { src: '/glass/hidden-gem.png', caption: 'Discover the Hidden Gem Cocktail, a vibrant blend of Absolut vodka, banana liqueur, and Blue Curacao for a tropical hue. Lime juice and Campari add zest and bittersweet notes, while egg white gives a silky finish. Garnished uniquely, it’s truly a spectacle.' },
    { src: '/glass/irish-coffee.png', caption: 'Indulge in this rich Irish Coffee, crafted with smooth Jameson Irish whiskey, Kahlua coffee liqueur, and a bold double shot of espresso. Sweetened with brown sugar and crowned with creamy coconut and vanilla foam and a sprinkle of cinnamon, it’s a warming delight.' },
    { src: '/glass/martini-1.png', caption: 'A classic cocktail redefined, this Martini features crisp Hendricks Gin and dry Martini, perfectly chilled and garnished with green olives for a savory touch.' },
    { src: '/glass/middle-eastern-mojito.png', caption: 'Enjoy a Middle Eastern twist on the classic Mojito, combining Bacardi white rum with vanilla, cinnamon, and elderflower syrups. Muddled fresh mint, red grapes, and green apple complement zesty lime juice, topped with soda water and garnished with a lime wedge for a vibrant cocktail.' },
    { src: '/glass/negroni-1.png', caption: 'A timeless classic, the Negroni features Hendricks Gin, vibrant Campari, and smooth Martini Rosso, all stirred over ice for a perfect balance of bitter and sweet.' },
    { src: '/glass/old-fashioned.png', caption: 'A timeless classic, the Old Fashioned is a perfect blend of rich bourbon or rye whiskey, aromatic bitters, a touch of sugar, and a twist of citrus.' },
    { src: '/glass/pinacolada-1.png', caption: 'A delightful mix of Bacardi white rum and Malibu rum combines with rich whipping cream and creamy coconut milk, brightened with fresh pineapple.' },
    { src: '/glass/pink-rose.png', caption: 'A fragrant blend of botanicals, delicately sweet with balanced acidity and a refined medium spirit.' },
    { src: '/glass/spiced-blanco.png', caption: 'Enjoy the Spiced Blanco Cocktail, a vibrant blend of Tequila Don Julio Blanco and infused rosemary thyme syrup, lifted by ginger and lime.' },
    { src: '/glass/the-boss.png', caption: 'Command attention with The Boss Cocktail, a bold blend of Woodford Reserve Rye Whiskey and Hennessy VSOP Cognac, layered with herbal and bittersweet depth.' },
    { src: '/glass/tom-collins.png', caption: 'A refreshing twist on the classic Tom Collins, featuring Harahorn gin, zesty lime juice, and sweet cane syrup over crushed ice.' },
    { src: '/glass/tropical-pearl.png', caption: 'Escape to paradise with the Tropical Pearl Cocktail, featuring aged Bacardi Gold Rhum with floral rose and vanilla notes.' },
    { src: '/glass/watermelon-margarita.png', caption: 'A refreshing Watermelon Margarita crafted with Don Julio Blanco tequila, Cointreau, and fresh lime juice, half-rimmed with salt and chili.' },
    { src: '/glass/whiskey-sour.png', caption: 'A refined Whiskey Sour featuring Jim Beam bourbon, yuzu syrup, lime juice, and a silky egg-white foam.' },
    { src: '/glass/white-cadillac.png', caption: 'The White Cadillac blends Galliano yellow and cacao white with rich cream and cinnamon for a luxurious finish.' },
  ];

  const featured = drinks.slice(0, 5);
  const collection = drinks.slice(5);

  return (
    <RevealOnScroll>
      <main className="glass-page">
        <section className="glass-hero">
          <div className="glass-hero__content">
            <p className="glass-hero__eyebrow">Cocktail Editorial Gallery</p>
            <h1 className="glass-hero__title">
              In the
              <span>Glass</span>
            </h1>
            <p className="glass-hero__subtitle">
              Every pour tells a story — precision, balance, and the pursuit of sensory harmony.
            </p>
          </div>

          <div className="glass-hero__stats" aria-label="Collection overview">
            <span>{drinks.length} Pours</span>
            <span>Editorial Archive</span>
            <span>Mixology Portfolio</span>
          </div>
        </section>

        <section className="bento-showcase" aria-label="Featured drinks">
          <article className="showcase-card showcase-card--large">
            <div className="showcase-media">
              <ImageCard src={featured[0].src} alt="Featured Drink 1" />
            </div>
            <div className="floating-caption">
              <span className="caption-index">01</span>
              <p>{featured[0].caption}</p>
            </div>
          </article>

          <article className="showcase-card showcase-card--tall">
            <div className="showcase-media">
              <ImageCard src={featured[1].src} alt="Featured Drink 2" />
            </div>
            <div className="floating-caption">
              <span className="caption-index">02</span>
              <p>{featured[1].caption}</p>
            </div>
          </article>

          {featured.slice(2).map((item, index) => (
            <article key={item.src} className="showcase-card">
              <div className="showcase-media">
                <ImageCard src={item.src} alt={`Featured Drink ${index + 3}`} />
              </div>
              <div className="floating-caption">
                <span className="caption-index">{String(index + 3).padStart(2, '0')}</span>
                <p>{item.caption}</p>
              </div>
            </article>
          ))}
        </section>

        <section className="collection-panel">
          <div className="collection-head">
            <div>
              <p className="collection-eyebrow">Discover Board</p>
              <h2 className="collection-title">The Collection</h2>
            </div>
          </div>

          <div className="masonry-layout">
            {collection.map((item, index) => (
              <article key={`${item.src}-${index}`} className="portfolio-card">
                <div className="portfolio-media">
                  <ImageCard src={item.src} alt={`Drink ${index + 6}`} />
                </div>
                <div className="floating-caption floating-caption--static">
                  <span className="caption-index">{String(index + 6).padStart(2, '0')}</span>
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
            <Link className="btn btn--ghost btn--sm" href="/food-ethos">
              Food Ethos →
            </Link>
            <Link className="btn btn--ghost btn--sm" href="/off-duty">
              Off Duty →
            </Link>
          </div>
        </section>

        <style jsx>{`
          .glass-page {
            width: min(1360px, calc(100% - 32px));
            margin: 0 auto;
            padding: 112px 0 64px;
            color: #171d1f;
          }

          .glass-hero {
            position: relative;
            overflow: hidden;
            min-height: clamp(360px, 42vw, 620px);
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

          .glass-hero::before {
            content: '';
            position: absolute;
            inset: 22px;
            border-radius: 30px;
            border: 1px solid rgba(214, 161, 58, 0.14);
            pointer-events: none;
          }

          .glass-hero::after {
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

          .glass-hero__content {
            position: relative;
            z-index: 1;
            max-width: 980px;
          }

          .glass-hero__eyebrow,
          .collection-eyebrow {
            margin: 0 0 14px;
            color: #9b6a20;
            font-size: 11px;
            font-weight: 950;
            letter-spacing: 0.2em;
            text-transform: uppercase;
          }

          .glass-hero__title {
            margin: 0;
            max-width: 1040px;
            font-size: clamp(70px, 12vw, 172px);
            line-height: 0.76;
            letter-spacing: -0.095em;
            text-transform: uppercase;
            color: #111;
          }

          .glass-hero__title span {
            display: block;
            margin-top: 16px;
            font-size: clamp(48px, 7vw, 116px);
            line-height: 0.88;
            font-weight: 700;
            letter-spacing: -0.075em;
            text-transform: none;
          }

          .glass-hero__subtitle {
            max-width: 680px;
            margin: 32px 0 0;
            color: rgba(23, 29, 31, 0.66);
            font-size: clamp(15px, 1.5vw, 19px);
            line-height: 1.72;
          }

          .glass-hero__stats {
            position: relative;
            z-index: 1;
            display: flex;
            gap: 10px;
            flex-wrap: wrap;
            margin-top: 34px;
          }

          .glass-hero__stats span {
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

          .bento-showcase {
            display: grid;
            grid-template-columns: 1.35fr 0.75fr 0.9fr;
            gap: 24px;
            align-items: start;
            margin-bottom: 24px;
          }

          .showcase-card,
          .portfolio-card,
          .collection-panel,
          .explore-block {
            position: relative;
            border: 1px solid rgba(214, 161, 58, 0.18);
            background: rgba(255, 255, 255, 0.74);
            box-shadow: 0 22px 70px rgba(11, 15, 16, 0.11);
            backdrop-filter: blur(16px);
          }

          .showcase-card,
          .portfolio-card {
            overflow: visible;
            border-radius: 32px;
            transition:
              transform 220ms ease,
              box-shadow 220ms ease,
              border-color 220ms ease;
          }

          .showcase-card:hover,
          .portfolio-card:hover {
            transform: translateY(-5px);
            border-color: rgba(214, 161, 58, 0.36);
            box-shadow: 0 36px 94px rgba(11, 15, 16, 0.16);
          }

          .showcase-card--large {
            grid-row: span 2;
            border-radius: 38px;
          }

          .showcase-card--tall {
            margin-top: 72px;
          }

          .showcase-media,
          .portfolio-media {
            width: 100%;
            overflow: visible;
            border-radius: inherit;
            background:
              radial-gradient(circle at 22% 0%, rgba(240, 185, 74, 0.12), transparent 34%),
              rgba(245, 240, 230, 0.45);
          }

          .showcase-media {
            padding: 12px;
          }

          .portfolio-media {
            padding: 10px;
          }

          .floating-caption {
            position: relative;
            z-index: 2;
            width: calc(100% - 28px);
            margin: -6px auto 14px;
            padding: 16px;
            border-radius: 22px;
            border: 1px solid rgba(214, 161, 58, 0.18);
            background: rgba(255, 255, 255, 0.82);
            backdrop-filter: blur(16px);
            box-shadow: 0 16px 42px rgba(11, 15, 16, 0.1);
          }

          .floating-caption--static {
            margin: -4px auto 14px;
          }

          .caption-index {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            height: 28px;
            min-width: 42px;
            margin-bottom: 10px;
            padding: 0 11px;
            border-radius: 999px;
            color: #171d1f;
            background: linear-gradient(135deg, #f0b94a, #d6a13a);
            box-shadow: 0 10px 24px rgba(214, 161, 58, 0.24);
            font-size: 11px;
            font-weight: 950;
            letter-spacing: 0.08em;
          }

          .floating-caption p {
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

          .collection-panel {
            border-radius: 38px;
            padding: clamp(16px, 3vw, 34px);
          }

          .collection-head {
            display: grid;
            grid-template-columns: minmax(0, 0.82fr) minmax(260px, 0.48fr);
            gap: 24px;
            align-items: end;
            margin-bottom: 30px;
          }

          .collection-title {
            margin: 0;
            color: #171d1f;
            font-size: clamp(40px, 5vw, 82px);
            line-height: 0.92;
            letter-spacing: -0.085em;
          }

          .masonry-layout {
            columns: 3 310px;
            column-gap: 24px;
          }

          .portfolio-card {
            display: inline-block;
            width: 100%;
            margin: 0 0 24px;
            break-inside: avoid;
            page-break-inside: avoid;
          }

          :global(.showcase-media .image-card),
          :global(.portfolio-media .image-card) {
            width: 100% !important;
            border-radius: inherit !important;
            overflow: visible !important;
            background: transparent !important;
            box-shadow: none !important;
          }

          :global(.showcase-media img),
          :global(.portfolio-media img) {
            width: 100% !important;
            height: auto !important;
            object-fit: contain !important;
            display: block !important;
            border-radius: 24px !important;
          }

          .explore-block {
            margin-top: 24px;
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

          @media (max-width: 1120px) {
            .bento-showcase {
              grid-template-columns: 1fr 1fr;
            }

            .showcase-card--large {
              grid-column: span 2;
              grid-row: auto;
            }

            .showcase-card--tall {
              margin-top: 0;
            }

            .collection-head {
              grid-template-columns: 1fr;
            }
          }

          @media (max-width: 760px) {
            .glass-page {
              width: min(100% - 24px, 1360px);
              padding-top: 96px;
            }

            .glass-hero,
            .collection-panel {
              border-radius: 28px;
            }

            .glass-hero {
              min-height: 420px;
            }

            .bento-showcase {
              grid-template-columns: 1fr;
            }

            .showcase-card--large {
              grid-column: auto;
            }

            .showcase-card,
            .portfolio-card {
              border-radius: 26px;
            }

            .masonry-layout {
              columns: 1;
            }

            .floating-caption p {
              font-size: 13.5px;
              line-height: 1.72;
            }
          }
        `}</style>
      </main>
    </RevealOnScroll>
  );
}