export type MatchPhase =
  | "pre_match"
  | "first_half"
  | "half_time"
  | "second_half"
  | "stoppage"
  | "full_time";

export type CameraPresetId =
  | "globe-elgon"
  | "aerial"
  | "main"
  | "tight"
  | "high-tactical"
  | "18yd-south"
  | "18yd-north"
  | "behind-goal-south"
  | "behind-goal-north"
  | "reverse"
  | "dusk";

export interface MatchSectionDefinition {
  id: string;
  label: string;
  shortLabel: string;
  phase: MatchPhase;
  defaultPreset: CameraPresetId;
  implementedInSlice: boolean;
}

/**
 * Ordered section registry. Inserting a new section (e.g. v2's "tactical-cam"
 * between "home-end" and "stoppage-time") requires adding one entry here
 * without renumbering any code.
 */
export const MATCH_SECTIONS: readonly MatchSectionDefinition[] = [
  {
    id: "pre-match",
    label: "Pre-match",
    shortLabel: "PRE",
    phase: "pre_match",
    defaultPreset: "aerial",
    implementedInSlice: true,
  },
  {
    id: "team-news",
    label: "Team news",
    shortLabel: "XI",
    phase: "pre_match",
    defaultPreset: "aerial",
    implementedInSlice: true,
  },
  {
    id: "team-sheet",
    label: "Team sheet",
    shortLabel: "4-3-3",
    phase: "pre_match",
    defaultPreset: "main",
    implementedInSlice: true,
  },
  {
    id: "first-half",
    label: "First half",
    shortLabel: "1H",
    phase: "first_half",
    defaultPreset: "main",
    implementedInSlice: false,
  },
  {
    id: "half-time",
    label: "Half-time",
    shortLabel: "HT",
    phase: "half_time",
    defaultPreset: "tight",
    implementedInSlice: false,
  },
  {
    id: "second-half",
    label: "Second half",
    shortLabel: "2H",
    phase: "second_half",
    defaultPreset: "aerial",
    implementedInSlice: false,
  },
  {
    id: "home-end",
    label: "Home end",
    shortLabel: "HOME",
    phase: "second_half",
    defaultPreset: "aerial",
    implementedInSlice: false,
  },
  {
    id: "stoppage-time",
    label: "Stoppage time",
    shortLabel: "+MIN",
    phase: "stoppage",
    defaultPreset: "tight",
    implementedInSlice: false,
  },
  {
    id: "full-time",
    label: "Full time",
    shortLabel: "FT",
    phase: "full_time",
    defaultPreset: "dusk",
    implementedInSlice: false,
  },
] as const;

export function getSectionById(id: string): MatchSectionDefinition {
  return MATCH_SECTIONS.find((s) => s.id === id) ?? MATCH_SECTIONS[0];
}
