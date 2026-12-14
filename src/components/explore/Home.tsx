import { JourneyCards } from "../JourneyCards";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { HOME_END_COPY } from "@/content/secondHalf";

const chapters = [
  [
    "Cheminy, Uganda",
    "I’m the seventh of fourteen children and the first in my family to go to college. My uncle Joshua Cheptegei won Olympic gold twice. Back home in Kween, my family is known for distance running. I found my own discipline in software.",
  ],
  [
    "DeLand · September 2024",
    "I came to Stetson after a summer at Airtel Uganda. Today, more than 100 students use the Honors portal I built. I’ve also taught at least 20 students how to build and deploy their own websites.",
  ],
  [
    "Central Florida",
    "Through Rising Against All Odds I joined outreach and HIV prevention campaigns. At Hispanic Health Initiatives, I moved more than 20 years of records into a new database and built a bilingual website. " +
      HOME_END_COPY.bonner,
  ],
];
export function Roots({ go }: { go: (path: string) => void }) {
  const [index, set] = useState(0);
  return (
    <>
      <div className="profile27">
        <Image
          alt="Levi Cheptoyek"
          src="/capture/levi-portrait.png"
          width={62}
          height={73}
        />
        <div>
          <strong>Levi Cheptoyek</strong>
          <br />
          Computer Science · Stetson 2028
          <br />
          Finance, Civic and Social Responsibility
        </div>
      </div>
      <JourneyCards index={index} select={set} />
      <section aria-live="polite">
        <h4>{chapters[index][0]}</h4>
        <p>{chapters[index][1]}</p>
      </section>
      {index < 2 ? (
        <button className="back" onClick={() => set(index + 1)}>
          {index === 0 ? "Arriving at Stetson" : "Serving Central Florida"} →
        </button>
      ) : (
        <button className="back" onClick={() => go("leadership")}>
          Meet my community →
        </button>
      )}
      <Link className="back" href="/?story=1">
        Follow the flight from Kween ↗
      </Link>
    </>
  );
}
