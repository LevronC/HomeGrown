"use client";

import Image from "next/image";
import type { CameraPresetId } from "@/lib/sections/registry";
import { CAMERA_PRESETS } from "@/lib/stadium/presets";

interface StillFallbackProps {
  presetId: CameraPresetId;
}

export function StillFallback({ presetId }: StillFallbackProps) {
  const preset = CAMERA_PRESETS[presetId] ?? CAMERA_PRESETS.aerial;
  const src = `/stills/${preset.id}.png`;

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden bg-surface"
      aria-hidden="true"
    >
      <Image
        src={src}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover transition-opacity duration-500 ease-[var(--ease-out-expo)]"
      />
      <div className="absolute inset-0 bg-white/10" />
    </div>
  );
}
