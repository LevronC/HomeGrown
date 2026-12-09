"use client";

export interface DebugTelemetry {
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
  textures: number;
  estimatedTextureMb: number;
  preset: string;
}

export function DebugOverlay({ telemetry }: { telemetry: DebugTelemetry | null }) {
  if (!telemetry) return null;

  return (
    <aside
      aria-label="Renderer debug telemetry"
      className="fixed bottom-3 left-3 z-50 rounded-xl border border-black/20 bg-black/90 px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-white shadow-lg sm:bottom-5 sm:left-6"
    >
      <p className="mb-1 font-semibold uppercase tracking-[0.14em] text-hatter">
        Debug Telemetry (?debug=1)
      </p>
      <div className="grid grid-cols-2 gap-x-5 gap-y-0.5 tabular-nums">
        <span>FPS</span>
        <span className="text-right">{telemetry.fps}</span>
        <span>Frame time</span>
        <span className="text-right">{telemetry.frameTimeMs.toFixed(1)} ms</span>
        <span>Draw calls</span>
        <span className="text-right">{telemetry.drawCalls}</span>
        <span>Triangles</span>
        <span className="text-right">{telemetry.triangles.toLocaleString()}</span>
        <span>Textures</span>
        <span className="text-right">
          {telemetry.textures} (~{telemetry.estimatedTextureMb.toFixed(1)} MB)
        </span>
        <span>Camera preset</span>
        <span className="text-right">{telemetry.preset}</span>
      </div>
    </aside>
  );
}
