"use client";
import { JourneyCards } from "../JourneyCards";
import { useState } from "react";
const places = [
  ["Cheminy, Uganda", "I grew up in Kween, the seventh of fourteen children."],
  [
    "Stetson University",
    "In 2024, I came to DeLand to study computer science. I was the first in my family to go to college.",
  ],
  [
    "DeLand, Florida",
    "Through Bonner, I started measuring my work by whose lives it improves.",
  ],
];
export function Journey() {
  const [index, set] = useState(0);
  return (
    <figure className="journey">
      <JourneyCards
        index={index}
        select={set}
        names={places.map(([place]) => place)}
      />
      <figcaption aria-live="polite">
        <small>My journey</small>
        <h3>{places[index][0]}</h3>
        {places[index][1]}
      </figcaption>
    </figure>
  );
}
