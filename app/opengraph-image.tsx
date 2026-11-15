import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Kesar & Crumb, a bakery café in Amritsar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const fraunces = await readFile(join(process.cwd(), "node_modules/@fontsource/fraunces/files/fraunces-latin-600-normal.woff"));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#f6efe4",
          color: "#241910",
          padding: "80px",
          fontFamily: "Fraunces",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 6, color: "#9a6208" }}>RAMSAR ROAD · AMRITSAR</div>
        <div style={{ fontSize: 92, marginTop: 16 }}>Kesar & Crumb</div>
        <div style={{ fontSize: 40, color: "#a33b2b", marginTop: 8 }}>Saffron in the crumb.</div>
        <div style={{ fontSize: 24, marginTop: 24, color: "#6b5a48" }}>Sample site · not a real café</div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Fraunces", data: fraunces, weight: 600, style: "normal" }],
    },
  );
}
