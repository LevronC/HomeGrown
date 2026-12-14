"use client";
import { useMemo, useEffect } from "react";
import * as T from "three";
import { SPELLS } from "@/content/secondHalf";

const stops = [
  {
    year: "2024",
    label: "Airtel Uganda",
    location: "Kampala · Remote",
    stats: [
      ["10 h", "saved weekly"],
      ["60%", "less setup time"],
      ["50+", "devices"],
    ],
  },
  {
    year: "2024",
    label: "Stetson",
    location: "DeLand, Florida",
    stats: [
      ["2028", "graduating class"],
      ["B.S.", "Computer Science"],
    ],
  },
  {
    year: "2024",
    label: "Stetson Honors",
    location: "DeLand, Florida",
    stats: [
      ["100+", "students served"],
      ["20+", "students trained"],
    ],
  },
  {
    year: "2025",
    label: "Salvation Army",
    location: "Summer internship",
    stats: [
      ["IT", "access support"],
      ["Web", "site maintenance"],
    ],
  },
  {
    year: "2026",
    label: "AdventHealth",
    location: "DeLand, Florida",
    stats: [
      ["30 → 12", "minutes per ticket"],
      ["10 h", "saved weekly"],
      ["10% → 60%", "test coverage"],
    ],
  },
];
export function careerIndex(item: string) {
  const found = SPELLS.findIndex((s) => s.id === item);
  return found < 0 ? SPELLS.length - 1 : found;
}
export function Career({
  index,
  go,
}: {
  index: number;
  go: (s: string) => void;
}) {
  const role = SPELLS[index],
    stop = stops[index];
  const pick = (n: number) => go("experience/" + SPELLS[n].id);
  return (
    <section className="career">
      <div className="timeline" aria-label="Career timeline" role="group">
        {stops.map((s, j) => (
          <button
            key={SPELLS[j].id}
            className="playrow"
            aria-pressed={j === index}
            aria-label={SPELLS[j].club}
            onClick={() => pick(j)}
          >
            <i />
            {s.year}
            <small>
              {["Airtel", "Stetson", "Honors", "Salvation", "Health"][j]}
            </small>
          </button>
        ))}
      </div>
      <article key={role.id} aria-live="polite">
        <div className="job">
          <small>{role.dates}</small>
          <h2>{role.club}</h2>
          <strong>{role.role.split(" · ")[0]}</strong>
          <p>{stop.location}</p>
        </div>
        <div className="figures">
          {stop.stats.map(([figure, unit]) => (
            <div key={unit}>
              <b>{figure}</b>
              {unit}
            </div>
          ))}
        </div>
        <h4>{index === 1 ? "The move" : "My work"}</h4>
        {role.impact.map((p) => (
          <p key={p} className="result">
            {p}
          </p>
        ))}
        {index === 1 && (
          <p className="result">
            I was the first in my family to go to college. At Stetson I study
            computer science with minors in finance and civic and social
            responsibility.
          </p>
        )}
      </article>
      <div className="switchRoles">
        <button onClick={() => pick((index + 4) % 5)}>
          ← {index === 0 ? "Latest" : "Earlier"}
        </button>
        <span>{index + 1} / 5</span>
        <button onClick={() => pick((index + 1) % 5)}>
          {index === 4 ? "First" : "Later"} →
        </button>
      </div>
    </section>
  );
}
export function CareerBoard({
  index,
  active,
  go,
}: {
  index: number;
  active: boolean;
  go: (s: string) => void;
}) {
  const role = SPELLS[index],
    stop = stops[index];
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 1024;
    const c = canvas.getContext("2d")!;
    const fill = c.createLinearGradient(0, 0, 0, 1024);
    fill.addColorStop(0, active ? "#12865b" : "#063e34");
    fill.addColorStop(1, "#041612");
    c.fillStyle = fill;
    c.fillRect(0, 0, 512, 1024);
    c.textAlign = "center";
    function line(message: string, y: number, size: number, color = "#ffffff") {
      c.fillStyle = color;
      c.font = "900 " + size + "px sans-serif";
      c.fillText(message, 256, y, 463);
    }
    line("0" + (index + 1) + "   /   05", 90, 37, "#c4ff6a");
    line(stop.year, 262, 164);
    line(stop.label.toUpperCase(), 379, 56);
    const words = role.role.split(" · ")[0].split(" ");
    const mid = words.length > 3 ? Math.ceil(words.length / 2) : words.length;
    line(words.slice(0, mid).join(" "), 485, 36);
    line(words.slice(mid).join(" "), 533, 36);
    line(stop.stats[0][0], 720, 94, "#c4ff6a");
    line(stop.stats[0][1], 777, 34);
    line(role.dates.toUpperCase(), 945, 30);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, [role, stop, index, active]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group
      scale={0.86}
      position={[(index - 2) * 7, 0, -9]}
      onClick={(e) => {
        e.stopPropagation();
        go("experience/" + role.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <mesh position-y={0.115}>
        <boxGeometry args={[3.25, 0.23, 1.25]} />
        <meshStandardMaterial color="#18201d" />
      </mesh>
      <mesh position-y={3.1}>
        <boxGeometry args={[2.88, 5.82, 0.27]} />
        <meshStandardMaterial color="#263630" />
      </mesh>
      <mesh position={[0, 3.1, 0.142]}>
        <planeGeometry args={[2.8, 5.6]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      <mesh position-y={6.04}>
        <boxGeometry args={[2.93, 0.095, 0.36]} />
        <meshBasicMaterial
          color={active ? "#e7ffae" : "#537769"}
          toneMapped={false}
        />
      </mesh>
      {active && (
        <mesh position={[0, 0.03, 1.4]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[3.2, 0.17]} />
          <meshBasicMaterial color="#cdff64" />
        </mesh>
      )}
    </group>
  );
}
