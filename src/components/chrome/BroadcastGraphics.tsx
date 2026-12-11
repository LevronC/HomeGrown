"use client";

import { useSyncExternalStore } from "react";
import { MOMENTS_BY_ID, REPLAY_LABELS } from "@/content/firstHalf";
import { getReached, subscribeReached } from "@/lib/pitch/telestrationStore";
import { useLiveShot } from "@/lib/stadium/useLiveShot";

/**
 * Broadcast graphics over the scene for section 3: the live lower third, and in replays the replay
 * bug (with the camera angle, "Reverse-angle replay" on the east stand) plus the move's numbered key.
 * They follow the shot on screen, so they switch under the replay wipe together with the camera.
 * The readable copy is in the page flow (FirstHalf), so this layer is aria-hidden.
 */
export function BroadcastGraphics({ still = false }: { still?: boolean }) {
  const shot = useLiveShot((s) => (s.moveId ? `${s.moveId}|${s.replay ? "replay" : "live"}|${s.presetId}` : ""), "");
  const [moveId, kind, presetId] = shot.split("|");
  const moment = moveId ? MOMENTS_BY_ID[moveId] : null;
  if (!moment) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[5]" aria-hidden="true" data-broadcast={kind} data-move={moment.id}>
      {kind === "replay" ? (
        <div className="absolute right-3 top-[4.25rem] flex items-stretch overflow-hidden rounded-md shadow-sm sm:right-6 sm:top-[5.25rem]" data-replay-bug>
          <span className="font-broadcast flex items-center bg-stetson px-2.5 py-1 text-sm font-bold uppercase tracking-[0.16em] text-white sm:text-base">Replay</span>
          <span className="flex items-center bg-white px-2.5 py-1 text-xs font-medium text-black sm:text-sm">{REPLAY_LABELS[presetId] ?? "Replay"}</span>
        </div>
      ) : null}

      <div className="absolute inset-x-3 bottom-4 sm:inset-x-auto sm:bottom-8 sm:left-6 sm:max-w-xl">
        {kind === "replay" ? <MoveKey moveId={moment.id} still={still} /> : null}
        <div className="flex items-stretch overflow-hidden rounded-lg shadow-hero">
          <span className="font-broadcast tabular-nums-broadcast flex items-center bg-hatter px-3 text-2xl font-bold text-black sm:text-3xl">{moment.minute}&apos;</span>
          <div className="min-w-0 bg-white px-3 py-2 sm:px-4">
            <p className="flex items-center gap-2 text-base font-medium leading-tight text-black sm:text-xl">
              {moment.title}
              {kind === "live" ? (
                <span className="font-broadcast rounded-sm bg-black px-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">Live</span>
              ) : null}
            </p>
            <p className="mt-0.5 text-sm leading-snug text-muted sm:text-base">{kind === "replay" ? "The passing move" : moment.kicker}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Phones carry step numbers on the pitch; this key names each step, revealed as the pen reaches it.
 * On wide screens the labels on the pitch carry the names, so the key is hidden.
 */
function MoveKey({ moveId, still }: { moveId: string; still: boolean }) {
  const moment = MOMENTS_BY_ID[moveId];
  // The scene reports what the pen has drawn; the still route shows the finished move.
  const drawn = useSyncExternalStore(subscribeReached, () => getReached(moveId), () => 0);
  const reached = still ? moment.move.length : drawn;
  return (
    <ol className="mb-2 rounded-lg bg-white/95 px-3 py-2 text-[13px] leading-snug text-black shadow-sm md:hidden" data-move-key>
      {moment.move.map((n, i) => (
        <li key={n.id} className="tele-key flex gap-2" data-state={i < reached ? "in" : "out"}>
          <span className="font-broadcast tabular-nums-broadcast w-3 shrink-0 font-bold text-stetson">{i + 1}</span>
          <span>{n.label}</span>
        </li>
      ))}
    </ol>
  );
}
