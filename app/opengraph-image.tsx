import { ImageResponse } from "next/og";

export const alt = "Kesar & Crumb, a bakery café in Phagwara";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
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
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 6, color: "#9a6208" }}>GT ROAD · PHAGWARA</div>
        <div style={{ fontSize: 92, marginTop: 16 }}>Kesar & Crumb</div>
        <div style={{ fontSize: 40, color: "#a33b2b", marginTop: 8 }}>Saffron in the crumb.</div>
      </div>
    ),
    { ...size },
  );
}
