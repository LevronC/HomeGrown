const marks = {
  play: <path d="M6 4 19 12 6 20Z" />,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  mail: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="m3 6 9 7 9-7" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M5 16a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2" />
    </>
  ),
  check: <path d="m4 12 5 5L20 6" />,
  linkedin: (
    <path
      stroke="none"
      fill="currentColor"
      fillRule="evenodd"
      d="M3 2h18a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1ZM5 9h3v10H5zm1.5-4.5a1.7 1.7 0 1 0 .01 3.4A1.7 1.7 0 0 0 6.5 4.5ZM10 9h3v1.4c1.7-2.9 6.5-2.3 6.5 2.5V19h-3v-5.2c0-3.1-3.5-3.1-3.5 0V19h-3Z"
    />
  ),
  github: (
    <path
      stroke="none"
      fill="currentColor"
      d="M12 1.3A10.8 10.8 0 0 0 8.6 22.4c.5.1.7-.2.7-.5v-2c-3 .7-3.7-1.3-3.7-1.3-.5-1.3-1.2-1.6-1.2-1.6-1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 1.7 2.5 1.2 3.1.9.1-.7.4-1.2.7-1.5-2.4-.2-4.9-1.2-4.9-5.3 0-1.2.4-2.2 1.1-2.9-.1-.3-.5-1.4.1-2.9 0 0 .9-.3 3 1.1a10.7 10.7 0 0 1 5.5 0c2-1.4 3-1.1 3-1.1.6 1.5.2 2.6.1 2.9.7.7 1.1 1.7 1.1 2.9 0 4.1-2.6 5.1-5 5.3.4.4.8 1.1.8 2.1v2.9c0 .3.2.6.7.5A10.8 10.8 0 0 0 12 1.3Z"
    />
  ),
  resume: <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />,
  stadium: (
    <>
      <ellipse cx="12" cy="10" rx="10" ry="4" />
      <path d="M2 10v6q10 7 20 0v-6M6 7V3m12 4V3M6 13v5m12-5v5" />
    </>
  ),
  sound: <path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14" />,
  mute: <path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m-5 0 5-5" />,
  moon: <path d="M20.8 14a9.1 9.1 0 1 1-11-11A8.6 8.6 0 0 0 20.8 14Z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="m16 16 5 5" />
    </>
  ),
  arrow: <path d="M5 19 19 5M7 5h12v12" />,
  up: <path d="M12 21V4m-7 7 7-7 7 7" />,
  ball: (
    <>
      <circle cx="12" cy="12" r="10.5" fill="var(--card)" />
      <path
        fill="currentColor"
        strokeWidth="1"
        d="m12 7 5 3-2 6H9l-2-6zM9 2l3 2 3-2m6 5-1 4 2 2m-4 7-1-2-4 4m-7-2 1-2 4 4M3 7l1 4-2 2"
      />
      <path strokeWidth="1" d="M12 4v4m-8 3 4-1m8 0 4 1m-3 7-2-2m-6 0-2 2" />
    </>
  ),
};

export function Icon({ name }: { name: keyof typeof marks }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {marks[name]}
    </svg>
  );
}

export function Kit({ number }: { number: string }) {
  return (
    <svg
      className="q-kit"
      width="56"
      height="56"
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M23 4q9 7 18 0l10 4 12 13-10 9-5-5v34H16V25l-5 5-10-9L13 8Z"
      />
      <path
        fill="none"
        stroke="var(--trim)"
        strokeWidth="2"
        d="M21 5q11 14 22 0M4 18l10 9m36 0 10-9M16 55h32"
      />
      <path
        fill="none"
        stroke="white"
        opacity=".28"
        d="m16 25 2-9-9-4m39 13-2-9 9-4"
      />
      <text fill="white" x="32" y="42" textAnchor="middle">
        {number}
      </text>
    </svg>
  );
}
