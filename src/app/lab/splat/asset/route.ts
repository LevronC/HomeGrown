import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return new NextResponse(null, { status: 404 });
  }

  const assetPath = path.join(process.cwd(), "lab-assets", "butterfly.spz");
  if (!fs.existsSync(assetPath)) {
    return new NextResponse("Dev splat asset missing", { status: 404 });
  }

  const buf = fs.readFileSync(assetPath);
  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(buf.byteLength),
      "Cache-Control": "no-store",
    },
  });
}
