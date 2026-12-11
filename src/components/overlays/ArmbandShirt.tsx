import { ARMBAND_ARM } from "@/content/secondHalf";

/** Shirt drawing's horizontal centre (viewBox units). */
export const SHIRT_CENTER_X = 100;

/**
 * Which side of the drawing a sleeve is on. Seen from the back, the player's left arm is on the
 * viewer's left; seen from the front it is on the viewer's right.
 */
export function sleeveSide(arm: "left" | "right", view: "back" | "front"): "viewer-left" | "viewer-right" {
  const sameSide = view === "back";
  return (arm === "left") === sameSide ? "viewer-left" : "viewer-right";
}

/**
 * The No. 27 shirt from the back (name and number, as the crowd sees it), with the captain's armband
 * on the left arm. Plain shapes in Stetson green and white; no crest or sponsor.
 */
export function ArmbandShirt({ className }: { className?: string }) {
  const side = sleeveSide(ARMBAND_ARM, "back");
  // Sleeve centres: viewer-left sleeve around x 38, viewer-right around x 162.
  const bandX = side === "viewer-left" ? 22 : 146;
  return (
    <svg
      viewBox="0 0 200 190"
      role="img"
      aria-label={`Shirt number 27, CHEPTOYEK on the back, captain's armband on the ${ARMBAND_ARM} arm`}
      data-view="back"
      data-armband-arm={ARMBAND_ARM}
      className={`font-broadcast ${className ?? ""}`}
    >
      {/* Body and sleeves */}
      <path
        d="M70 12 Q100 26 130 12 L168 28 L196 74 L166 92 L154 74 L154 182 L46 182 L46 74 L34 92 L4 74 L32 28 Z"
        fill="var(--stetson-green)"
        stroke="#0a3f30"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Collar (back) */}
      <path d="M70 12 Q100 22 130 12" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
      {/* Sleeve cuffs */}
      <path d="M4 74 L34 92" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
      <path d="M196 74 L166 92" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
      {/* Name and number */}
      <text x={SHIRT_CENTER_X} y="62" textAnchor="middle" fill="#ffffff" fontWeight="700" fontSize="17" letterSpacing="2">
        CHEPTOYEK
      </text>
      <text x={SHIRT_CENTER_X} y="150" textAnchor="middle" fill="#ffffff" fontWeight="700" fontSize="84">
        27
      </text>
      {/* Captain's armband on the left arm (viewer's left from the back) */}
      <g data-armband={side} transform={`rotate(${side === "viewer-left" ? 33 : -33} ${bandX + 16} 52)`}>
        <rect x={bandX} y="46" width="32" height="12" rx="2" fill="#ffffff" stroke="#0a3f30" strokeWidth="1.5" />
        <text x={bandX + 16} y="55.5" textAnchor="middle" fill="var(--stetson-green)" fontWeight="700" fontSize="10">
          C
        </text>
      </g>
    </svg>
  );
}
