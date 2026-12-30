import type { Photo } from '../data/anniversary';

/** "1" in a local review build: photos with cleared:false are shown from public/_reference/ with a visible tag. */
export const REFERENCE = import.meta.env.VITE_REFERENCE_IMAGES === '1';

/** src and srcSet for an <img>. reference: shown only in a review build, not cleared for publishing. */
export type Resolved = { src: string; srcSet: string; reference: boolean } | null;

/** The published file for a photo, or null when it must not be shown (the layout then omits it — never a placeholder). */
export function resolve(photo: Photo | null | undefined): Resolved {
  if (!photo) return null;
  // Not cleared: an own folder that never leaves the machine, or nothing at all.
  const dir = photo.cleared ? 'images' : REFERENCE ? '_reference' : null;
  if (!dir) return null;
  const base = `${import.meta.env.BASE_URL}${dir}/${photo.file}`;
  return {
    // For browsers without srcset: the largest one. The others choose from the list by themselves.
    src: `${base}-${photo.widths[photo.widths.length - 1]}.webp`,
    srcSet: photo.widths.map((width) => `${base}-${width}.webp ${width}w`).join(', '),
    reference: !photo.cleared,
  };
}
