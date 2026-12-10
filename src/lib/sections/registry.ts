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

/**
 * How the camera arrives at a section's preset as the section scrolls in.
 * - `globe`: Section 0 only. The globe-to-stadium move, ending on `aerial`.
 * - `scrub`: eased move from the previous pose, tied 1:1 to scroll.
 * - `cut`:   hard cut at the midpoint of the entry window (live broadcast cut).
 */
export type CameraTransition = "globe" | "scrub" | "cut";

export interface MatchSectionDefinition {
  id: string;
  label: string;
  shortLabel: string;
  phase: MatchPhase;
  /** Camera preset this section settles on (docs/SHOTLIST.md). */
  defaultPreset: CameraPresetId;
  cameraTransition: CameraTransition;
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
    cameraTransition: "globe",
    implementedInSlice: true,
  },
  {
    id: "team-news",
    label: "Team news",
    shortLabel: "XI",
    phase: "pre_match",
    defaultPreset: "aerial",
    cameraTransition: "scrub",
    implementedInSlice: true,
  },
  {
    id: "team-sheet",
    label: "Team sheet",
    shortLabel: "4-3-3",
    phase: "pre_match",
    defaultPreset: "behind-goal-south",
    cameraTransition: "scrub",
    implementedInSlice: true,
  },
  {
    id: "first-half",
    label: "First half",
    shortLabel: "1H",
    phase: "first_half",
    defaultPreset: "main",
    cameraTransition: "cut",
    implementedInSlice: false,
  },
  {
    id: "half-time",
    label: "Half-time",
    shortLabel: "HT",
    phase: "half_time",
    defaultPreset: "tight",
    cameraTransition: "scrub",
    implementedInSlice: false,
  },
  {
    id: "second-half",
    label: "Second half",
    shortLabel: "2H",
    phase: "second_half",
    defaultPreset: "aerial",
    cameraTransition: "scrub",
    implementedInSlice: false,
  },
  {
    id: "home-end",
    label: "Home end",
    shortLabel: "HOME",
    phase: "second_half",
    defaultPreset: "aerial",
    cameraTransition: "scrub",
    implementedInSlice: false,
  },
  {
    id: "stoppage-time",
    label: "Stoppage time",
    shortLabel: "+MIN",
    phase: "stoppage",
    defaultPreset: "tight",
    cameraTransition: "scrub",
    implementedInSlice: false,
  },
  {
    id: "full-time",
    label: "Full time",
    shortLabel: "FT",
    phase: "full_time",
    defaultPreset: "dusk",
    cameraTransition: "scrub",
    implementedInSlice: false,
  },
] as const;

export function getSectionById(id: string): MatchSectionDefinition {
  return MATCH_SECTIONS.find((s) => s.id === id) ?? MATCH_SECTIONS[0];
}
