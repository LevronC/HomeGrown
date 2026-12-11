import Link from "next/link";

export const QUICK_VIEW_URL = "https://cheptoyek-levi-portfolio.vercel.app/";

export function QuickViewLink() {
  return (
    <Link
      href={QUICK_VIEW_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Quick view: open recruiter portfolio in a new tab"
      className="fixed right-3 top-3 z-50 inline-flex min-h-11 items-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-medium text-black shadow-sm transition-colors duration-200 ease-[var(--ease-ui)] hover:border-stetson hover:bg-stetson hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stetson sm:right-6 sm:top-5 sm:text-sm"
    >
      <span>Quick view</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="h-3.5 w-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 12 12 4M6 4h6v6" />
      </svg>
    </Link>
  );
}
