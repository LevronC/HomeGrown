import { MatchdayShell } from "@/components/sections/MatchdayShell";
import type { CameraPresetId } from "@/lib/sections/registry";
import { CAMERA_PRESETS } from "@/lib/stadium/presets";

interface PageProps {
  searchParams: Promise<{
    preset?: string;
    still?: string;
    passingMove?: string;
  }>;
}

export default async function HomePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const presetCandidate = params.preset as CameraPresetId | undefined;
  const validPreset =
    presetCandidate && presetCandidate in CAMERA_PRESETS
      ? presetCandidate
      : null;

  return (
    <MatchdayShell
      initialPreset={validPreset}
      stillCaptureMode={params.still === "1"}
      previewPassingMove={params.passingMove === "1"}
    />
  );
}
