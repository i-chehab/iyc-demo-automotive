import { expect, test } from "@playwright/test";

// The GLB is the contract between the Blender generator and the runtime: material names
// drive re-skinning, Rim_<Design>_<corner> nodes drive the wheel option.
test("model contract: named materials, wheel nodes and size budget", async ({ request }, info) => {
  test.skip(info.project.name !== "desktop", "asset check runs once");
  const res = await request.get("/models/arc01.glb");
  expect(res.ok()).toBe(true);
  const buf = await res.body();
  expect(buf.readUInt32LE(0)).toBe(0x46546c67); // "glTF"
  expect(buf.byteLength).toBeLessThan(2.5 * 1024 * 1024);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8")) as {
    materials: { name: string }[];
    nodes: { name?: string }[];
  };
  const mats = gltf.materials.map((m) => m.name);
  for (const m of ["Paint", "Canopy", "Trim", "Satin", "Tyre", "Rim", "Disc", "Caliper", "Cavity", "LampFront", "LampRear"]) {
    expect(mats).toContain(m);
  }
  const nodes = new Set(gltf.nodes.map((n) => n.name));
  for (const corner of ["FL", "FR", "RL", "RR"]) {
    for (const part of ["Rim_Monolith", "Rim_Vane", "Rim_Lattice", "Tyre", "Disc", "Caliper"]) {
      expect(nodes.has(`${part}_${corner}`), `${part}_${corner}`).toBe(true);
    }
  }
  expect(nodes.has("Body")).toBe(true);
});
