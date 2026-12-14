export function JourneyCards({
  index,
  select,
  names,
}: {
  index: number;
  select: (index: number) => void;
  names?: string[];
}) {
  return (
    <div className="chapters27" role="group" aria-label="My journey">
      {["Kween", "Stetson", "Bonner"].map((label, i) => (
        <button
          key={label}
          type="button"
          aria-pressed={index === i}
          aria-label={names?.[i]}
          onClick={() => select(i)}
        >
          <span aria-hidden="true">0{i + 1}</span>
          {label}
        </button>
      ))}
    </div>
  );
}
