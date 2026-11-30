/**
 * Configuration options supported by the ARC-01 model.
 * Every option maps to something that exists in public/models/arc01.glb:
 * paint -> "Paint" material, wheels -> Rim_<Design>_* meshes,
 * trim -> "Trim" / "Rim" / "Caliper" materials, light -> scene lighting + "Lamp*" materials.
 */

export const PAINTS = ["basalt", "chalk", "oxide", "fjord", "sand"] as const;
export const WHEELS = ["monolith", "vane", "lattice"] as const;
export const TRIMS = ["graphite", "bronze", "titanium"] as const;
export const LIGHTS = ["studio", "dusk", "night"] as const;
export const VIEWS = ["threeQuarter", "profile", "front", "rear", "top", "wheel"] as const;

export type Paint = (typeof PAINTS)[number];
export type Wheel = (typeof WHEELS)[number];
export type Trim = (typeof TRIMS)[number];
export type Light = (typeof LIGHTS)[number];
export type View = (typeof VIEWS)[number];

export interface Config {
  paint: Paint;
  wheel: Wheel;
  trim: Trim;
  light: Light;
}

export const DEFAULT_CONFIG: Config = {
  paint: "basalt",
  wheel: "vane",
  trim: "graphite",
  light: "studio",
};

export interface PaintSpec {
  color: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  code: string;
}

export const PAINT_SPECS: Record<Paint, PaintSpec> = {
  basalt: { color: "#2b2d30", metalness: 0.6, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05, code: "BAS" },
  chalk: { color: "#e6e2d9", metalness: 0.0, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.06, code: "CHK" },
  oxide: { color: "#8a3520", metalness: 0.55, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, code: "OXD" },
  fjord: { color: "#1d3a41", metalness: 0.62, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, code: "FJD" },
  sand: { color: "#a49883", metalness: 0.12, roughness: 0.78, clearcoat: 0, clearcoatRoughness: 0.5, code: "SND" },
};

export interface TrimSpec {
  trim: string;
  trimRoughness: number;
  rim: string;
  rimRoughness: number;
  caliper: string;
  swatch: string;
  code: string;
}

export const TRIM_SPECS: Record<Trim, TrimSpec> = {
  graphite: { trim: "#2c2d2f", trimRoughness: 0.38, rim: "#3b3c3f", rimRoughness: 0.32, caliper: "#1b1c1d", swatch: "#34353a", code: "GRA" },
  bronze: { trim: "#7a5a36", trimRoughness: 0.3, rim: "#80633f", rimRoughness: 0.3, caliper: "#b08d5f", swatch: "#8a6a43", code: "BRZ" },
  titanium: { trim: "#a7aaae", trimRoughness: 0.22, rim: "#b9bcc0", rimRoughness: 0.24, caliper: "#ddd7ca", swatch: "#b3b6ba", code: "TIT" },
};

export const WHEEL_CODES: Record<Wheel, string> = { monolith: "MON", vane: "VAN", lattice: "LAT" };
export const LIGHT_CODES: Record<Light, string> = { studio: "STU", dusk: "DSK", night: "NGT" };

/** Mesh-name prefix inside the GLB for each wheel design. */
export const WHEEL_MESH: Record<Wheel, string> = {
  monolith: "Rim_Monolith",
  vane: "Rim_Vane",
  lattice: "Rim_Lattice",
};

export function configCode(c: Config): string {
  return ["A01", PAINT_SPECS[c.paint].code, WHEEL_CODES[c.wheel], TRIM_SPECS[c.trim].code, LIGHT_CODES[c.light]].join("-");
}

function pick<T extends string>(list: readonly T[], v: string | null): T | undefined {
  return v && (list as readonly string[]).includes(v) ? (v as T) : undefined;
}

export function configFromSearch(search: string): Config {
  const p = new URLSearchParams(search);
  return {
    paint: pick(PAINTS, p.get("paint")) ?? DEFAULT_CONFIG.paint,
    wheel: pick(WHEELS, p.get("wheel")) ?? DEFAULT_CONFIG.wheel,
    trim: pick(TRIMS, p.get("trim")) ?? DEFAULT_CONFIG.trim,
    light: pick(LIGHTS, p.get("light")) ?? DEFAULT_CONFIG.light,
  };
}

export function configToSearch(c: Config, existing: string): string {
  const p = new URLSearchParams(existing);
  (Object.keys(c) as (keyof Config)[]).forEach((k) => {
    if (c[k] === DEFAULT_CONFIG[k]) p.delete(k);
    else p.set(k, c[k]);
  });
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Facts measured from the generated asset (see README "Asset pipeline"). */
export const MODEL_FACTS = {
  glbKiB: 2029,
  triangles: 166660,
  lengthM: 4.62,
  wheelbaseM: 2.8,
  widthM: 1.97,
  heightM: 1.21,
};
