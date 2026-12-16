import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../lib/cn.js";
import { PHOTO_CREDITS, type PhotoId, photoSrc, shortCredit } from "../content/photos.js";

export interface PhotoProps {
  id: PhotoId;
  /** CSS sizes; the 320 px file is picked for anything up to about 320 px wide. */
  sizes?: string;
  className?: string;
  /** Eager only for the first photo on screen. */
  eager?: boolean;
}

/** A credited photo, decorative (alt=""), cropped to its box. */
export function Photo({ id, sizes = "320px", className, eager = false }: PhotoProps): JSX.Element {
  return (
    <img
      src={photoSrc(id, 640)}
      srcSet={`${photoSrc(id, 320)} 320w, ${photoSrc(id, 640)} 640w`}
      sizes={sizes}
      alt=""
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={cn("object-cover", className)}
    />
  );
}

/** "Photo: Author · Licence", linked to the Commons page. */
export function PhotoCredit({ id, className }: { id: PhotoId; className?: string }): JSX.Element {
  const { t } = useTranslation();
  return (
    <a
      href={PHOTO_CREDITS[id].source}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("text-meta text-ink-secondary underline-offset-2 hover:underline", className)}
    >
      {t("photo.credit", { credit: shortCredit(id) })}
    </a>
  );
}

/** One line crediting several photos, for screens with small photos (task rows, chips). */
export function PhotoCredits({ ids }: { ids: readonly PhotoId[] }): JSX.Element | null {
  const { t } = useTranslation();
  const unique = [...new Set(ids)];
  if (unique.length === 0) return null;
  return (
    <p className="text-meta text-ink-secondary">
      {t("photo.credits")}{" "}
      {unique.map((id, i) => (
        <span key={id}>
          {i === 0 ? null : "; "}
          <a
            href={PHOTO_CREDITS[id].source}
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-2 hover:underline"
          >
            {shortCredit(id)}
          </a>
        </span>
      ))}
    </p>
  );
}
