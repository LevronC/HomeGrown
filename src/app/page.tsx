import Explore from "@/components/explore/Explore";
import fs from "node:fs";
import path from "node:path";
import { MOMENTS_BY_ID } from "@/content/firstHalf";
import { MatchdayShell } from "@/components/sections/MatchdayShell";
import type { ToneMappingMode } from "@/components/stadium/StadiumCanvas";
import type { CameraPresetId } from "@/lib/sections/registry";
import { CAMERA_PRESETS } from "@/lib/stadium/presets";

interface PageProps {
  searchParams: Promise<{
    story?:string;
    preset?: string;
    still?: string;
    passingMove?: string;
    move?: string;
    tonemap?: string;
    debug?: string;
  }>;
}

export default async function HomePage({ searchParams }: PageProps) {
  const params = await searchParams;
  if (!params.story && !params.preset && !params.still && !params.debug && !params.move && !params.passingMove) return <Explore/>;
  const presetCandidate = params.preset as CameraPresetId | undefined;
  const validPreset =
    presetCandidate && presetCandidate in CAMERA_PRESETS
      ? presetCandidate
      : null;

  const toneMapping: ToneMappingMode =
    params.tonemap === "aces" ? "aces" : "agx";

  const preparedPortraitPath = path.join(
    process.cwd(),
    "public/capture/levi-portrait.png"
  );
  const portraitSrc = fs.existsSync(preparedPortraitPath)
    ? "/capture/levi-portrait.png"
    : null;

  return (
    <MatchdayShell
      initialPreset={validPreset}
      stillCaptureMode={params.still === "1"}
      previewMove={params.move && MOMENTS_BY_ID[params.move] ? params.move : params.passingMove === "1" ? "gripper" : null}
      toneMapping={toneMapping}
      debugEnabled={params.debug === "1"}
      portraitSrc={portraitSrc}
    />
  );
}
