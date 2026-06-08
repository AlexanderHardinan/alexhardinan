'use client';

import Image from 'next/image';
import { useState } from 'react';

export default function ImageCard({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="image-card">
      <Image
        src={src}
        alt={alt}
        width={600}
        height={400}
        quality={58}
        placeholder="blur"
        blurDataURL="/placeholder.png"
        loading="lazy"
        decoding="async"
        sizes="(max-width: 620px) 100vw, (max-width: 980px) 50vw, 33vw"
        onLoad={() => setLoaded(true)}
        className={`image-card__img ${loaded ? 'is-loaded' : ''}`}
      />

      <style jsx>{`
        .image-card {
          position: relative;
          width: 100%;
          border-radius: 12px;
          overflow: hidden;
          background: rgba(0, 0, 0, 0.04);
          transform: translateZ(0);
          contain: layout paint;
          content-visibility: auto;
          contain-intrinsic-size: 400px;
          transition: transform 0.4s ease, box-shadow 0.4s ease;
        }

        .image-card:hover {
          transform: scale(1.02) translateZ(0);
          box-shadow: 0 8px 22px rgba(0, 0, 0, 0.25);
        }

        :global(.image-card__img) {
          display: block;
          width: 100%;
          height: auto;
          opacity: 0;
          transform: scale(1.01);
          transition: opacity 0.45s ease-in-out, transform 0.45s ease-in-out;
          will-change: opacity;
        }

        :global(.image-card__img.is-loaded) {
          opacity: 1;
          transform: scale(1);
        }

        @media (max-width: 620px) {
          .image-card {
            border-radius: 10px;
          }
        }
      `}</style>
    </div>
  );
}