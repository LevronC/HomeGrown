"use client";

import dynamic from "next/dynamic";

const SplatHarness = dynamic(
  () => import("./SplatHarness").then((m) => m.SplatHarness),
  { ssr: false }
);

export function SplatClientShell({ url }: { url: string }) {
  return <SplatHarness url={url} />;
}
