import { ImageResponse } from "next/og";

export const alt = "Lib3via: How well do you know Liberia?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Same flag maths as the logo in page.tsx, scaled up
const W = 380;
const H = 200;
const STRIPE = H / 11;
const CANTON = STRIPE * 6;
const STAR = Array.from({ length: 10 }, (_, k) => {
  const a = ((-90 + k * 36) * Math.PI) / 180;
  const r = (k % 2 ? 7.3 : 19) * (H / 100);
  return (
    (CANTON / 2 + r * Math.cos(a)).toFixed(1) + "," + (CANTON / 2 + r * Math.sin(a)).toFixed(1)
  );
}).join(" ");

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
          padding: 90,
          background: "#071426",
          color: "#f4f7fc",
        }}
      >
        <div style={{ display: "flex", width: W, height: H, position: "relative", flexDirection: "column" }}>
          {Array.from({ length: 11 }, (_, n) => (
            <div key={n} style={{ width: W, height: STRIPE, background: n % 2 === 0 ? "#BF0A30" : "#FFFFFF" }} />
          ))}
          <svg width={CANTON} height={CANTON} style={{ position: "absolute", top: 0, left: 0 }}>
            <rect width={CANTON} height={CANTON} fill="#002868" />
            <polygon points={STAR} fill="#FFFFFF" />
          </svg>
        </div>
        <div style={{ display: "flex", marginTop: 56, fontSize: 132, fontWeight: 800, letterSpacing: -3 }}>
          Lib<span style={{ color: "#f0788e" }}>3</span>via
        </div>
        <div style={{ display: "flex", marginTop: 16, fontSize: 52, color: "#b9c7dc" }}>
          How well do you know Liberia?
        </div>
      </div>
    ),
    size
  );
}
