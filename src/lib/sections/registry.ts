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
  | "half-time"
  | "second-half"
  | "home-end"
  | "dusk";

/**
 * How the camera arrives at a section's preset as the section scrolls in.
 * - `globe`: Section 0 only. The globe-to-stadium move, ending on `aerial`.
 * - `scrub`: eased move from the previous pose, tied 1:1 to scroll.
 * - `cut`:   hard cut at the midpoint of the entry window (live broadcast cut).
 */
export type CameraTransition = "globe" | "scrub" | "cut";

/**
 * A camera beat inside a section (BRIEF 6.5): live play from a west-side preset, or a replay
 * from a second preset. Each shot has a marker element `#shot-<id>` in the page; its entry
 * window works like a section's. `cut` hard-cuts at the window midpoint; `wipe` cuts under the
 * replay wipe (into and out of replays), so the switch is never seen.
 */
export interface SectionShot {
  id: string;
  preset: CameraPresetId;
  transition: "cut" | "wipe";
  /** Replay beat (freeze-frame with telestration). Replay-only presets are allowed only here. */
  replay?: boolean;
  /**
   * Preset on portrait screens (aspect < 1), when the landscape angle cannot hold the shot. Replays
   * may use any angle; a live shot's portrait preset must stay on the west side like its landscape one.
   */
  portraitPreset?: CameraPresetId;
  /** Passing move shown in this shot (content id). */
  moveId?: string;
}

export interface MatchSectionDefinition {
  id: string;
  label: string;
  shortLabel: string;
  phase: MatchPhase;
  /** Camera preset this section settles on (docs/SHOTLIST.md). */
  defaultPreset: CameraPresetId;
  cameraTransition: CameraTransition;
  /** Beats after the section's own entry shot, in page order. */
  shots?: readonly SectionShot[];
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
    // Each moment opens live from the main camera, then wipes into a replay from a second
    // preset and wipes back out to live play (BRIEF 6.5). The section's own entry is the
    // kickoff cut to `main`. On portrait screens every replay is from high behind the goal,
    // so the pitch runs up the screen and fills it.
    shots: [
      { id: "gripper-live", preset: "main", transition: "cut", moveId: "gripper" },
      { id: "gripper-replay", preset: "high-tactical", portraitPreset: "behind-goal-south", transition: "wipe", replay: true, moveId: "gripper" },
      { id: "mukwano-live", preset: "main", transition: "wipe", moveId: "mukwano" },
      { id: "mukwano-replay", preset: "reverse", portraitPreset: "behind-goal-south", transition: "wipe", replay: true, moveId: "mukwano" },
      { id: "floor-live", preset: "main", transition: "wipe", moveId: "floor" },
      { id: "floor-replay", preset: "behind-goal-south", transition: "wipe", replay: true, moveId: "floor" },
      { id: "board", preset: "main", transition: "wipe" },
    ],
    implementedInSlice: true,
  },
  {
    id: "half-time",
    label: "Half-time",
    shortLabel: "HT",
    phase: "half_time",
    // High and still over the empty pitch (the scrub in is the only move: long and slow).
    defaultPreset: "half-time",
    cameraTransition: "scrub",
    implementedInSlice: true,
  },
  {
    id: "second-half",
    label: "Second half",
    shortLabel: "2H",
    phase: "second_half",
    // Aerial on wide screens; its own portrait frame so the pitch fills a phone (not aerial's
    // portrait, which the section 0 handover depends on).
    defaultPreset: "second-half",
    cameraTransition: "scrub",
    implementedInSlice: true,
  },
  {
    id: "home-end",
    label: "Home end",
    shortLabel: "HOME",
    phase: "second_half",
    // The camera turns to the home (west) stand. Not live play: a crowd shot from the east side.
    defaultPreset: "home-end",
    cameraTransition: "scrub",
    implementedInSlice: true,
  },
  {
    id: "stoppage-time",
    label: "Stoppage time",
    shortLabel: "+MIN",
    phase: "stoppage",
    defaultPreset: "tight",
    cameraTransition: "scrub",
    implementedInSlice: true,
  },
  {
    id: "full-time",
    label: "Full time",
    shortLabel: "FT",
    phase: "full_time",
    // Dusk: the sun drops and the floodlights come on as the section scrolls in (MatchLighting).
    defaultPreset: "dusk",
    cameraTransition: "scrub",
    implementedInSlice: true,
  },
] as const;

/** Every wipe shot in page order (the replay wipe latch counts how many have been passed). */
export const WIPE_SHOTS: readonly SectionShot[] = MATCH_SECTIONS.flatMap((s) => s.shots ?? []).filter((s) => s.transition === "wipe");

export function getSectionById(id: string): MatchSectionDefinition {
  return MATCH_SECTIONS.find((s) => s.id === id) ?? MATCH_SECTIONS[0];
}
