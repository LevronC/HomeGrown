/**
 * An open [CONFIRM] item (BRIEF 2.5): copy Levi has not supplied or approved yet. It renders as a
 * visible, styled placeholder wherever it sits, in dev and in production alike, so it can never pass
 * for real copy. `npm run check:content` renders the production build and fails if any is on the page.
 */
export function Confirm({ note }: { note: string }) {
  return (
    <mark
      data-confirm={note}
      className="rounded-md border border-dashed border-stetson bg-white px-1.5 py-0.5 font-mono text-[0.85em] text-stetson"
    >
      [CONFIRM: {note}]
    </mark>
  );
}
