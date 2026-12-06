/* eslint-disable @next/next/no-img-element -- CMS cover photos of unknown size (same approach as SchoolArt) */
import type { ReactNode } from 'react';
import { coverColor, coverGlyph } from '../domain/post-display';

/** Article cover: photo when set, otherwise the mockup's generated cover (stage colour + hanok roof + Korean glyph). */
export function PostCover({ coverUrl, stages, categoryCode, className = 'pcover', alt = '', priority, children, ...rest }: {
  coverUrl: string | null; stages: number[]; categoryCode: string; className?: string; alt?: string; priority?: boolean; children?: ReactNode;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'children'>) {
  return (
    <div className={className} style={{ ['--c1' as string]: coverColor(stages) }} {...rest}>
      {coverUrl
        ? <img className="ph-img" src={coverUrl} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" />
        : (
          <>
            <svg className="roof" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden>
              <path d="M0 52 C60 50 110 40 150 14 C190 40 240 50 300 52" fill="none" stroke="currentColor" strokeWidth="1.2" />
              <path d="M30 54 H270" stroke="currentColor" />
            </svg>
            <span className="gl" lang="ko" aria-hidden>{coverGlyph(categoryCode)}</span>
          </>
        )}
      {children}
    </div>
  );
}
