import type { Wheel } from "@/lib/options";

/** Small line drawings of each rim study, matching the geometry in the GLB. */
export function WheelGlyph({ wheel }: { wheel: Wheel }) {
  const spokes: string[] = [];
  const polar = (r: number, a: number) => `${(24 + r * Math.cos(a)).toFixed(2)},${(24 + r * Math.sin(a)).toFixed(2)}`;
  if (wheel === "monolith") {
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const w = (29 * Math.PI) / 180;
      spokes.push(`M${polar(6, a - w * 0.9)} L${polar(17, a - w)} A17 17 0 0 1 ${polar(17, a + w)} L${polar(6, a + w * 0.9)} Z`);
    }
  } else if (wheel === "vane") {
    for (let i = 0; i < 10; i++) {
      const a = (i * 2 * Math.PI) / 10;
      spokes.push(`M${polar(6, a)} Q${polar(12, a + 0.2)} ${polar(17, a + 0.56)}`);
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const a = (i * 2 * Math.PI) / 6;
      spokes.push(`M${polar(6, a - 0.08)} L${polar(17, a - 0.12)}`);
      spokes.push(`M${polar(6, a + 0.08)} L${polar(17, a + 0.12)}`);
    }
  }
  return (
    <svg className="wheel-glyph" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="24" cy="24" r="17.5" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <circle cx="24" cy="24" r="5" fill="currentColor" />
      {spokes.map((d, i) => (
        <path
          key={i}
          d={d}
          fill={wheel === "monolith" ? "currentColor" : "none"}
          fillOpacity={wheel === "monolith" ? 0.85 : undefined}
          stroke="currentColor"
          strokeWidth={wheel === "monolith" ? 0 : 2}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
