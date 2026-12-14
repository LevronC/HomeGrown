"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getScrollState, subscribeScroll } from "@/lib/scroll/scrollStore";

type Mode = "system" | "day" | "night";

function applyMode(mode: Mode) {
  const night =
    mode === "night" ||
    (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.match = night ? "night" : "day";
  window.dispatchEvent(new Event("match-appearance"));
}

// A looping bed of filtered noise provides stand ambience. Section cues raise the envelope.
export function createStandSound(chant: HTMLAudioElement, stadium=false) {
  const ctx = new AudioContext();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  let previous = 0;
  for (let i = 0; i < samples.length; i++) {
    previous = (previous + Math.random() * 0.12 - 0.06) / 1.02;
    samples[i] = previous;
  }
  const voices = ctx.createBufferSource();
  voices.buffer = buffer;
  voices.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 620;
  filter.Q.value = 0.55;
  const volume = ctx.createGain();
  volume.gain.value = 0.001;
  voices.connect(filter).connect(volume).connect(ctx.destination);
  voices.start();

  chant.volume = 0.54;
  function sing() {
    chant.currentTime = 0;
    void chant.play().catch(() => {});
  }
  const level = () =>
    (stadium || getScrollState().globe >= 0.94) && !document.hidden ? 0.28 : 0.001;
  function cheer() {
    if (level() < 0.01) return;
    const now = ctx.currentTime;
    // Short overlapping vowel calls add recognisable voices to the diffuse crowd bed.
    for (let voice = 0; voice < 8; voice++) {
      const start = now + voice * 0.055;
      const fundamental = 130 + voice * 16;
      const throat = ctx.createOscillator();
      throat.type = "sawtooth";
      throat.frequency.setValueAtTime(fundamental, start);
      throat.frequency.exponentialRampToValueAtTime(
        fundamental * 1.22,
        start + 0.28,
      );
      throat.frequency.exponentialRampToValueAtTime(
        fundamental * 0.97,
        start + 0.82,
      );
      const vowel = ctx.createBiquadFilter();
      vowel.type = "bandpass";
      vowel.frequency.value = 600 + voice * 35;
      vowel.Q.value = 2.4;
      const envelope = ctx.createGain();
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(0.012, start + 0.18);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
      throat.connect(vowel).connect(envelope).connect(volume);
      throat.onended = () => {
        throat.disconnect();
        vowel.disconnect();
        envelope.disconnect();
      };
      throat.start(start);
      throat.stop(start + 0.92);
    }
    volume.gain.cancelScheduledValues(now);
    volume.gain.setTargetAtTime(0.95, now, 0.16);
    volume.gain.setTargetAtTime(level(), now + 0.6, 0.7);
  }
  let last = "";
  let lastLevel = -1;
  function sync() {
    const next = getScrollState().activeSectionId;
    if (lastLevel !== level()) {
      lastLevel = level();
      volume.gain.cancelScheduledValues(ctx.currentTime);
      volume.gain.setTargetAtTime(lastLevel, ctx.currentTime, 0.2);
    }
    if (next !== last && ["team-sheet", "home-end"].includes(next)) cheer();
    if (next === "home-end" && next !== last && !document.hidden) sing();
    if (document.hidden || next !== "home-end") chant.pause();
    last = next;
  }
  const off = subscribeScroll(sync);
  sync();
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("match-cheer", cheer);
  return {
    start: () => ctx.resume(),
    sing,
    cue(kick=false){
      const tone=ctx.createOscillator(), gain=ctx.createGain(),t=ctx.currentTime;
      tone.frequency.setValueAtTime(kick?165:1960,t);
      tone.frequency.exponentialRampToValueAtTime(kick?40:2350,t+.11);
      gain.gain.setValueAtTime(kick?.5:.038,t);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.24);
      tone.connect(gain).connect(volume);tone.start(t);tone.stop(t+.26);
    },
    close() {
      chant.pause();
      off();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("match-cheer", cheer);
      void ctx.close();
    },
  };
}

export function subscribeAppearance(notify: () => void) {
  window.addEventListener("match-appearance", notify);
  return () => window.removeEventListener("match-appearance", notify);
}
export function MatchSettings() {
  const mode = useSyncExternalStore(
    subscribeAppearance,
    () => document.documentElement.dataset.preference || "system",
    () => "system",
  );
  const [error, setError] = useState("");
  const solo = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    const track = solo.current;
    const play = () => {
      window.dispatchEvent(new Event("match-cheer"));
      if (!track) return;
      if(!track.paused){track.pause();return;}
      track.currentTime = 0;
      void track.play().catch(() => setError("Chant unavailable."));
    };
    const stop = () => {
      if (document.hidden) track?.pause();
    };
    document.addEventListener("visibilitychange", stop);
    window.addEventListener("hatters-call", play);
    return () => {
      track?.pause();
      document.removeEventListener("visibilitychange", stop);
      window.removeEventListener("hatters-call", play);
    };
  }, []);
  const [sound, setSound] = useState(false);

  const audio = useRef<ReturnType<typeof createStandSound> | null>(null);
  useEffect(() => {
    let preference: Mode = "system";
    try {
      const saved = localStorage.getItem("match-mode");
      if (saved === "day" || saved === "night") preference = saved;
    } catch {}

    const update = () => {
      if (document.documentElement.dataset.preference === "system")
        applyMode("system");
    };
    document.documentElement.dataset.preference = preference;
    applyMode(preference);
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", update);
    return () => {
      mq.removeEventListener("change", update);
      audio.current?.close();
    };
  }, []);
  return (
    <details id="match-settings" className="match-settings">
      <summary>Match settings</summary>
      <div>
        <label>
          Appearance
          <select
            value={mode}
            onChange={(e) => {
              const value = e.target.value as Mode;

              document.documentElement.dataset.preference = value;
              applyMode(value);
              try {
                localStorage.setItem("match-mode", value);
              } catch {}
            }}
          >
            <option value="system">System</option>
            <option value="day">Day match</option>
            <option value="night">Night match</option>
          </select>
        </label>
        <button
          aria-pressed={sound}
          onClick={async () => {
            solo.current?.pause();
            if (audio.current) {
              audio.current.close();
              audio.current = null;
              setSound(false);
              return;
            }
            try {
              if(!solo.current)return;
              audio.current = createStandSound(solo.current);
              await audio.current.start();
              setSound(Boolean(audio.current));
              setError("");
            } catch {
              audio.current?.close();
              audio.current = null;
              setError("Crowd sound unavailable.");
            }
          }}
        >
          Crowd sound · {sound ? "On" : "Off"}
        </button>
        {error && <p role="status">{error}</p>}
      </div>
      <audio id="stand-chant" ref={solo} preload="none" src="/capture/hatters.mp3" />
    </details>
  );
}
