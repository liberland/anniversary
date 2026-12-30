import type { Photo as PhotoT } from '../data/anniversary';
import { resolve } from '../lib/photo';

type ImgProps = { photo: PhotoT; sizes: string; eager?: boolean; className?: string };
// sizes  how wide the photo is on the page, so that the browser downloads no more than it needs
// eager  for the photo at the top, which must not wait until the visitor scrolls

/** A bare <img> for a photo (or nothing at all if it is not cleared). */
export function Img({ photo, sizes, eager, className }: ImgProps) {
  const files = resolve(photo);
  if (!files) return null;
  return (
    <img
      className={className}
      src={files.src}
      srcSet={files.srcSet}
      sizes={sizes}
      alt={photo.alt}
      width={photo.width}
      height={photo.height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      // Lower case and spread in, because React 18 does not know this attribute yet.
      {...(eager ? { fetchpriority: 'high' } : {})}
      style={photo.focus ? { objectPosition: photo.focus } : undefined}
    />
  );
}

type FigProps = ImgProps & { caption?: boolean; children?: React.ReactNode };

/**
 * A captioned photograph. Returns null when the photo is not cleared, so a section simply recomposes
 * around the photographs it has — there is no placeholder state.
 */
export function Figure({ photo, sizes, eager, className = '', caption = true, children }: FigProps) {
  const files = resolve(photo);
  if (!files) return null;
  return (
    <figure className={`ph ${className}`.trim()}>
      <div className="ph-frame">
        <Img photo={photo} sizes={sizes} eager={eager} />
        {files.reference && <span className="ref-tag">Reference · not cleared</span>}
      </div>
      {children}
      {caption && photo.caption && <figcaption>{photo.caption}</figcaption>}
    </figure>
  );
}
