"use client";

import dynamic from "next/dynamic";
import Image from "next/image";

export type PortraitMode = "photo" | "splat";

export interface PlayerPortraitProps {
  /** Switch between "photo" (v1) and "splat" (when capture arrives) in one line. */
  mode?: PortraitMode;
  /** Prepared portrait URL (e.g. /capture/levi-portrait.png) when available. */
  photoSrc?: string | null;
  /** Splat URL (e.g. /capture/levi.spz) when mode === "splat". */
  splatUrl?: string;
  alt?: string;
  className?: string;
}

const SplatHarness = dynamic(
  () => import("./SplatHarness").then((m) => m.SplatHarness),
  { ssr: false }
);

function SilhouettePlaceholder({ alt }: { alt: string }) {
  return (
    <div
      role="img"
      aria-label={alt}
      className="relative flex h-full w-full flex-col items-center justify-end overflow-hidden bg-surface"
    >
      {/* Subtle west-southwest late-afternoon key light gradient */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_22%_28%,rgba(255,255,255,0.85),transparent_62%)]"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 240 300"
        className="relative z-10 h-[88%] w-[88%]"
        fill="none"
      >
        {/* Head & neck neutral silhouette */}
        <circle cx="120" cy="88" r="34" fill="#d5cfc4" />
        <path d="M104 118h32v22h-32z" fill="#d5cfc4" />
        {/* Plain Stetson-green kit torso with white collar trim */}
        <path
          d="M44 298c4-74 28-130 60-144l16 14 16-14c32 14 56 70 60 144H44Z"
          fill="#095540"
        />
        <path
          d="M98 152c7 11 14 16 22 16s15-5 22-16"
          stroke="#ffffff"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
      <p className="relative z-10 mb-3 rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] font-medium text-muted">
        Portrait pending (/capture/photo/levi.jpg)
      </p>
    </div>
  );
}

export function PlayerPortrait({
  mode = "photo",
  photoSrc = null,
  splatUrl = "/capture/levi.spz",
  alt,
  className = "",
}: PlayerPortraitProps) {
  return (
    <div
      className={`relative aspect-[4/5] w-full overflow-hidden rounded-xl border sm:rounded-2xl border-black/10 bg-surface ${className}`}
    >
      {mode === "splat" ? (
        <SplatHarness url={splatUrl} />
      ) : photoSrc ? (
        <Image
          src={photoSrc}
          // The current photo is a studio headshot, not a kit photo (REVIEW V1); describe what is shown.
          alt={alt ?? "Portrait of Levi Cheptoyek"}
          fill
          sizes="(min-width: 768px) 200px, (min-width: 640px) 160px, 96px"
          className="object-cover object-top"
        />
      ) : (
        <SilhouettePlaceholder alt={alt ?? "Kit silhouette, Stetson green, No. 27"} />
      )}
    </div>
  );
}
