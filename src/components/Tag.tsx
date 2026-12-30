import type { ReactNode } from 'react';

/** Small rounded status pill. "prov" marks something provisional. */
export function Pill({ children, prov, ok }: { children: ReactNode; prov?: boolean; ok?: boolean }) {
  return <span className={`pill${prov ? ' pill-prov' : ''}${ok ? ' pill-ok' : ''}`}>{children}</span>;
}

/** A decorative arrow. ↗ is for links that leave the site. */
export const Arrow = ({ c: character = '→' }: { c?: string }) => <span className="arrow" aria-hidden="true">{character}</span>;
/** Tells screen readers what the ↗ tells the eyes. */
export const NewTab = () => <span className="vh"> (opens in a new tab)</span>;

/** Renders text with any e-mail address turned into a mailto link. */
export function Linkify({ text }: { text: string }) {
  // Splitting by a pattern in brackets keeps the addresses: text, address, text, address, …
  const pieces = text.split(/([^\s@]+@[^\s@]+\.[a-z]{2,})/i);
  return <>{pieces.map((piece, i) => (i % 2 ? <a key={i} href={`mailto:${piece}`}>{piece}</a> : piece))}</>;
}
