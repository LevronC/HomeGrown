import { notFound } from "next/navigation";
import { SplatClientShell } from "@/components/splat/SplatClientShell";

export default function LabSplatPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <SplatClientShell url="/lab/butterfly.spz" />;
}
