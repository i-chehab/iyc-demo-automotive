/**
 * Imperative Three.js viewer for the ARC-01 GLB.
 * Renders on demand only (camera motion, tweens, option changes), so an idle
 * page costs no GPU time. Browser-only: import dynamically from a client component.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { gsap } from "gsap";
import {
  PAINT_SPECS,
  TRIM_SPECS,
  WHEEL_MESH,
  WHEELS,
  type Config,
  type Light,
  type View,
} from "./options";

interface ViewPose {
  position: [number, number, number];
  target: [number, number, number];
}

// three.js space: +X = nose, +Y = up, +Z = the car's right-hand side.
export const VIEW_POSES: Record<View, ViewPose> = {
  threeQuarter: { position: [5.35, 1.38, 4.05], target: [0.05, 0.5, 0] },
  profile: { position: [0, 0.72, 8.6], target: [0, 0.56, 0] },
  front: { position: [7.2, 1.0, 1.9], target: [0.2, 0.52, 0] },
  rear: { position: [-5.6, 1.6, -3.7], target: [-0.1, 0.56, 0] },
  top: { position: [0.6, 9.2, 1.1], target: [0, 0.3, 0] },
  wheel: { position: [2.75, 0.5, 2.55], target: [1.38, 0.38, 0.84] },
};

interface LightingPreset {
  exposure: number;
  key: { color: string; intensity: number; position: [number, number, number] };
  rim: { color: string; intensity: number; position: [number, number, number] };
  lampFront: number;
  lampRear: number;
  pool: number;
  glow: number;
  shadow: number;
}

const LIGHTING: Record<Light, LightingPreset> = {
  studio: {
    exposure: 1.0,
    key: { color: "#ffffff", intensity: 1.0, position: [2, 8, 3] },
    rim: { color: "#e4e9f0", intensity: 0.5, position: [-6, 3, -4] },
    lampFront: 1.6,
    lampRear: 1.4,
    pool: 0,
    glow: 0,
    shadow: 0.9,
  },
  dusk: {
    exposure: 1.0,
    key: { color: "#ffa766", intensity: 2.0, position: [-6, 2.2, 3] },
    rim: { color: "#8496c8", intensity: 0.9, position: [5, 3, -5] },
    lampFront: 3.4,
    lampRear: 3.2,
    pool: 0.16,
    glow: 0,
    shadow: 0.75,
  },
  night: {
    exposure: 1.1,
    key: { color: "#a9bbdc", intensity: 0.35, position: [-4, 6, 5] },
    rim: { color: "#cbd8ff", intensity: 2.2, position: [-6, 2.2, -5] },
    lampFront: 9,
    lampRear: 7,
    pool: 0.6,
    glow: 0.5,
    shadow: 0.55,
  },
};

/**
 * Procedural reflection environments (no HDR files): a gradient dome plus emissive
 * panels. The panels are what draw the long highlights across paint and glass.
 */
function envScene(mode: Light): THREE.Scene {
  const scene = new THREE.Scene();
  const dome = new THREE.SphereGeometry(40, 48, 24);
  const stops: Record<Light, [THREE.Color, THREE.Color, THREE.Color]> = {
    // zenith, horizon, ground (linear, HDR-scaled)
    studio: [new THREE.Color(0.2, 0.2, 0.21), new THREE.Color(0.42, 0.41, 0.4), new THREE.Color(0.07, 0.068, 0.065)],
    dusk: [new THREE.Color(0.04, 0.055, 0.12), new THREE.Color(0.62, 0.36, 0.22), new THREE.Color(0.035, 0.03, 0.028)],
    night: [new THREE.Color(0.006, 0.008, 0.014), new THREE.Color(0.03, 0.035, 0.05), new THREE.Color(0.004, 0.004, 0.005)],
  };
  const [top, mid, bot] = stops[mode];
  const pos = dome.attributes.position!;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const h = pos.getY(i) / 40;
    if (h >= 0) c.copy(mid).lerp(top, Math.pow(h, 0.6));
    else c.copy(mid).lerp(bot, Math.min(1, -h * 4));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  dome.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  scene.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));

  const panel = (
    w: number,
    h: number,
    intensity: number,
    color: string,
    p: [number, number, number],
    lookAt: [number, number, number] = [0, 0.5, 0],
  ) => {
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    m.color.multiplyScalar(intensity);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(...p);
    mesh.lookAt(...lookAt);
    scene.add(mesh);
  };

  if (mode === "studio") {
    panel(12, 3.2, 9, "#ffffff", [0, 9, 0], [0, 0, 0]); // overhead softbox
    panel(18, 0.9, 11, "#ffffff", [0, 3.2, 9]); // side strips -> door/shoulder lines
    panel(18, 0.9, 11, "#ffffff", [0, 3.2, -9]);
    panel(18, 1.6, 2.5, "#f2efe8", [0, 0.9, 10]); // low bounce card for the lower body
    panel(18, 1.6, 2.5, "#f2efe8", [0, 0.9, -10]);
    panel(4, 6, 3, "#f4f1ea", [11, 3, 0]);
    panel(4, 6, 2.2, "#eef1f6", [-11, 3, 0]);
  } else if (mode === "dusk") {
    panel(2.2, 0.9, 26, "#ffb070", [-18, 3.0, 10]); // low sun
    panel(18, 0.5, 1.6, "#9fb0e0", [0, 7, -6]);
    panel(10, 0.6, 2.2, "#ffcf9e", [0, 1.4, 12]);
  } else {
    panel(18, 0.22, 9, "#dfe8ff", [0, 6.5, 4.5]); // thin cool strips trace roof and shoulders
    panel(18, 0.22, 9, "#dfe8ff", [0, 6.5, -4.5]);
    panel(0.35, 5, 7, "#cfdcff", [-10, 2.2, 0]); // tail rim
    panel(14, 0.3, 3.5, "#b9c8ee", [0, 1.1, 10]); // low line along the sill
  }
  return scene;
}

// Camera moves must finish on wall-clock time even when frames are slow (low-end GPUs,
// software WebGL). GSAP's default lag smoothing would stretch them across many slow frames.
gsap.ticker.lagSmoothing(0);

export type EngineStatus = "loading" | "ready" | "error";

export interface EngineOptions {
  reducedMotion: boolean;
  onStatus: (s: EngineStatus, progress?: number) => void;
  onCamera?: (azimuthDeg: number, polarDeg: number, distance: number) => void;
  /** Fired when the user moves the camera directly (drag, wheel, pinch, keys). */
  onInteract?: () => void;
  /** Reports the rim designs actually visible on the loaded model (used by tests). */
  onApplied?: (visibleRims: string[]) => void;
}

export class ArcEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private container: HTMLElement;
  private opts: EngineOptions;
  private raf = 0;
  private dirty = true;
  private tweening = 0;
  private resizeObs: ResizeObserver;
  private model?: THREE.Object3D;
  private rims: Record<string, THREE.Object3D[]> = {};
  private key = new THREE.DirectionalLight();
  private rim = new THREE.DirectionalLight();
  private shadowMat?: THREE.MeshBasicMaterial;
  private poolMat?: THREE.MeshBasicMaterial;
  private rearPoolMat?: THREE.MeshBasicMaterial;
  private glowMat?: THREE.MeshBasicMaterial;
  private envMaps: Partial<Record<Light, THREE.Texture>> = {};
  private pmrem: THREE.PMREMGenerator;
  private disposed = false;
  private config?: Config;

  readonly mats = {
    paint: new THREE.MeshPhysicalMaterial({ name: "Paint" }),
    // smoked glass: near-black body, mirror-like clear coat so the strip lights read as reflections
    canopy: new THREE.MeshPhysicalMaterial({
      name: "Canopy",
      color: "#0a0d11",
      metalness: 0,
      roughness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.0,
      envMapIntensity: 1.3,
    }),
    trim: new THREE.MeshStandardMaterial({ name: "Trim", metalness: 1 }),
    rim: new THREE.MeshStandardMaterial({ name: "Rim", metalness: 1 }),
    caliper: new THREE.MeshPhysicalMaterial({
      name: "Caliper",
      metalness: 0.2,
      roughness: 0.35,
      clearcoat: 0.6,
      clearcoatRoughness: 0.15,
    }),
    disc: new THREE.MeshStandardMaterial({ name: "Disc", color: "#6a6d70", metalness: 1, roughness: 0.38 }),
    // rubber: dark, soft sheen rather than black plastic
    tyre: new THREE.MeshPhysicalMaterial({
      name: "Tyre",
      color: "#1a1a1b",
      roughness: 0.74,
      sheen: 0.35,
      sheenRoughness: 0.6,
      sheenColor: "#5a5a5a",
    }),
    satin: new THREE.MeshStandardMaterial({ name: "Satin", color: "#16171a", metalness: 0.35, roughness: 0.48 }),
    cavity: new THREE.MeshStandardMaterial({ name: "Cavity", color: "#050506", roughness: 0.95 }),
    lampFront: new THREE.MeshStandardMaterial({
      name: "LampFront",
      color: "#f2efe8",
      emissive: "#f6f2ea",
      roughness: 0.2,
    }),
    lampRear: new THREE.MeshStandardMaterial({
      name: "LampRear",
      color: "#3d0806",
      emissive: "#ff2a1c",
      roughness: 0.25,
    }),
  };

  constructor(container: HTMLElement, canvas: HTMLCanvasElement, opts: EngineOptions) {
    this.container = container;
    this.opts = opts;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      // MSAA is redundant on high-density screens and expensive on weak GPUs.
      antialias: (window.devicePixelRatio || 1) < 1.5,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;

    this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
    const start = VIEW_POSES.threeQuarter;
    const intro = opts.reducedMotion ? 1 : 1.35;
    this.camera.position.set(start.position[0] * intro, start.position[1] * 1.6, start.position[2] * intro);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.envFor("studio");

    this.key.position.set(...LIGHTING.studio.key.position);
    this.rim.position.set(...LIGHTING.studio.rim.position);
    this.scene.add(this.key, this.rim);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(...start.target);
    this.controls.enableDamping = !opts.reducedMotion;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.4;
    this.controls.maxDistance = 13;
    this.controls.minPolarAngle = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.rotateSpeed = 0.7;
    this.controls.zoomSpeed = 0.8;
    this.controls.addEventListener("change", () => this.requestRender());
    this.controls.addEventListener("start", () => {
      gsap.killTweensOf([this.camera.position, this.controls.target]);
      this.opts.onInteract?.();
    });

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);
    this.resize();
  }

  private envFor(mode: Light): THREE.Texture {
    let tex = this.envMaps[mode];
    if (!tex) {
      const scene = envScene(mode);
      tex = this.pmrem.fromScene(scene, 0.02).texture;
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
          (m.material as THREE.Material).dispose();
        }
      });
      this.envMaps[mode] = tex;
    }
    return tex;
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (!w || !h) return;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.75 : 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // hold the horizontal field of view (~45°) so the car keeps its width on narrow stages
    const hfov = THREE.MathUtils.degToRad(45);
    const vfov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hfov / 2) / (w / h)));
    this.camera.fov = THREE.MathUtils.clamp(vfov, 26, 58);
    this.camera.updateProjectionMatrix();
    this.requestRender();
  }

  requestRender() {
    this.dirty = true;
    if (!this.raf && !this.disposed) this.raf = requestAnimationFrame(this.frame);
  }

  private frame = () => {
    this.raf = 0;
    const moved = this.controls.update();
    if (this.dirty || moved || this.tweening > 0) {
      this.renderer.render(this.scene, this.camera);
      this.dirty = false;
      this.reportCamera();
    }
    if (moved || this.tweening > 0) this.raf = requestAnimationFrame(this.frame);
  };

  private reportCamera() {
    if (!this.opts.onCamera) return;
    const offset = this.camera.position.clone().sub(this.controls.target);
    const s = new THREE.Spherical().setFromVector3(offset);
    this.opts.onCamera(
      Math.round(THREE.MathUtils.radToDeg(s.theta)),
      Math.round(THREE.MathUtils.radToDeg(s.phi)),
      Math.round(s.radius * 100) / 100,
    );
  }

  async load(url: string) {
    this.opts.onStatus("loading", 0);
    const loader = new GLTFLoader();
    try {
      const gltf = await loader.loadAsync(url, (e) => {
        if (e.lengthComputable) this.opts.onStatus("loading", e.loaded / e.total);
      });
      if (this.disposed) return;
      this.model = gltf.scene;
      this.prepareModel(gltf.scene);
      this.scene.add(gltf.scene);
      this.addGround();
      // options chosen before the model arrived (URL, early clicks) must reach the new meshes
      if (this.config) this.applyConfig(this.config);
      this.renderer.compile(this.scene, this.camera);
      this.opts.onStatus("ready", 1);
      this.goTo("threeQuarter", this.opts.reducedMotion);
    } catch (err) {
      console.error("[arc01] model load failed", err);
      this.opts.onStatus("error");
    }
  }

  private prepareModel(root: THREE.Object3D) {
    const byName: Record<string, THREE.Material> = {
      Paint: this.mats.paint,
      Canopy: this.mats.canopy,
      Trim: this.mats.trim,
      Rim: this.mats.rim,
      Caliper: this.mats.caliper,
      Disc: this.mats.disc,
      Tyre: this.mats.tyre,
      Satin: this.mats.satin,
      Cavity: this.mats.cavity,
      LampFront: this.mats.lampFront,
      LampRear: this.mats.lampRear,
    };
    for (const w of WHEELS) this.rims[WHEEL_MESH[w]] = [];
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        const swap = (m: THREE.Material) => byName[m.name.replace(/\.\d+$/, "")] ?? m;
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
      }
      for (const prefix of Object.keys(this.rims)) {
        if (o.name.startsWith(prefix)) this.rims[prefix]!.push(o);
      }
    });
  }

  private addGround() {
    const tex = new THREE.TextureLoader().load("/images/ground-shadow.png", () => this.requestRender());
    tex.colorSpace = THREE.SRGBColorSpace;
    // Cycles shadow-catcher render: shadow density lives in the PNG alpha channel.
    this.shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: LIGHTING.studio.shadow,
    });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), this.shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    shadow.renderOrder = -1;
    this.scene.add(shadow);

    // soft light pool cast by the front lamp bar (night/dusk)
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,248,235,1)");
    grad.addColorStop(1, "rgba(255,248,235,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const poolTex = new THREE.CanvasTexture(c);
    poolTex.colorSpace = THREE.SRGBColorSpace;
    this.poolMat = new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6), this.poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(3.5, 0.003, 0);
    this.scene.add(pool);

    // faint red spill behind the tail light line
    this.rearPoolMat = this.poolMat.clone();
    this.rearPoolMat.color.set("#ff3a2a");
    const rearPool = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.4), this.rearPoolMat);
    rearPool.rotation.x = -Math.PI / 2;
    rearPool.position.set(-2.75, 0.003, 0);
    this.scene.add(rearPool);

    // night: a broad cool floor glow behind the car so the silhouette reads against it
    this.glowMat = this.poolMat.clone();
    this.glowMat.color.set("#8ea4d6");
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), this.glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(-1.2, 0.001, -2.4);
    glow.renderOrder = -2;
    this.scene.add(glow);
  }

  applyConfig(c: Config) {
    this.config = c;
    const p = PAINT_SPECS[c.paint];
    this.mats.paint.color.set(p.color);
    this.mats.paint.metalness = p.metalness;
    this.mats.paint.roughness = p.roughness;
    this.mats.paint.clearcoat = p.clearcoat;
    this.mats.paint.clearcoatRoughness = p.clearcoatRoughness;

    const t = TRIM_SPECS[c.trim];
    this.mats.trim.color.set(t.trim);
    this.mats.trim.roughness = t.trimRoughness;
    this.mats.rim.color.set(t.rim);
    this.mats.rim.roughness = t.rimRoughness;
    this.mats.caliper.color.set(t.caliper);

    for (const w of WHEELS) {
      const show = w === c.wheel;
      for (const o of this.rims[WHEEL_MESH[w]] ?? []) o.visible = show;
    }
    if (this.model) {
      this.opts.onApplied?.(
        Object.entries(this.rims)
          .filter(([, objs]) => objs.length > 0 && objs.every((o) => o.visible))
          .map(([prefix]) => prefix),
      );
    }
    this.setLighting(c.light);
  }

  private setLighting(mode: Light) {
    const L = LIGHTING[mode];
    this.scene.environment = this.envFor(mode);
    this.renderer.toneMappingExposure = L.exposure;
    this.key.color.set(L.key.color);
    this.key.intensity = L.key.intensity;
    this.key.position.set(...L.key.position);
    this.rim.color.set(L.rim.color);
    this.rim.intensity = L.rim.intensity;
    this.rim.position.set(...L.rim.position);
    this.mats.lampFront.emissiveIntensity = L.lampFront;
    this.mats.lampRear.emissiveIntensity = L.lampRear;
    if (this.shadowMat) this.shadowMat.opacity = L.shadow;
    if (this.poolMat) this.poolMat.opacity = L.pool;
    if (this.rearPoolMat) this.rearPoolMat.opacity = L.pool * 0.45;
    if (this.glowMat) this.glowMat.opacity = L.glow;
    this.requestRender();
  }

  goTo(view: View, instant = false) {
    const pose = VIEW_POSES[view];
    gsap.killTweensOf([this.camera.position, this.controls.target]);
    if (instant) {
      this.camera.position.set(...pose.position);
      this.controls.target.set(...pose.target);
      this.controls.update();
      this.requestRender();
      return;
    }
    const done = () => {
      this.tweening = Math.max(0, this.tweening - 1);
    };
    const common = { duration: 1.15, ease: "power3.inOut", onUpdate: () => this.requestRender() };
    this.tweening += 2;
    this.requestRender();
    gsap.to(this.camera.position, {
      x: pose.position[0],
      y: pose.position[1],
      z: pose.position[2],
      ...common,
      onComplete: done,
      onInterrupt: done,
    });
    gsap.to(this.controls.target, {
      x: pose.target[0],
      y: pose.target[1],
      z: pose.target[2],
      ...common,
      onComplete: done,
      onInterrupt: done,
    });
  }

  /** Keyboard orbit: angles in degrees, zoom as a distance multiplier. */
  nudge(dAzimuth: number, dPolar: number, zoom = 1) {
    gsap.killTweensOf([this.camera.position, this.controls.target]);
    this.opts.onInteract?.();
    const offset = this.camera.position.clone().sub(this.controls.target);
    const s = new THREE.Spherical().setFromVector3(offset);
    s.theta += THREE.MathUtils.degToRad(dAzimuth);
    s.phi = THREE.MathUtils.clamp(
      s.phi + THREE.MathUtils.degToRad(dPolar),
      this.controls.minPolarAngle,
      this.controls.maxPolarAngle,
    );
    s.radius = THREE.MathUtils.clamp(s.radius * zoom, this.controls.minDistance, this.controls.maxDistance);
    this.camera.position.copy(this.controls.target).add(new THREE.Vector3().setFromSpherical(s));
    this.controls.update();
    this.requestRender();
  }

  setReducedMotion(reduced: boolean) {
    this.opts.reducedMotion = reduced;
    this.controls.enableDamping = !reduced;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    gsap.killTweensOf([this.camera.position, this.controls.target]);
    this.resizeObs.disconnect();
    this.controls.dispose();
    this.model?.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.geometry.dispose();
    });
    Object.values(this.mats).forEach((m) => m.dispose());
    this.shadowMat?.map?.dispose();
    this.poolMat?.map?.dispose();
    [this.shadowMat, this.poolMat, this.rearPoolMat, this.glowMat].forEach((m) => m?.dispose());
    Object.values(this.envMaps).forEach((t) => t?.dispose());
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}

export function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
