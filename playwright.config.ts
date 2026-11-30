import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 4182);
const BASE = `http://127.0.0.1:${PORT}`;

// Default: SwiftShader software WebGL (portable, works without a GPU).
// E2E_GPU=1 runs the same suite on the machine's real GPU through ANGLE's OpenGL backend.
// E2E_CHROMIUM=/path/to/chrome uses an already-installed Chromium when the browser build
// pinned by @playwright/test isn't downloaded (e.g. offline or sandboxed machines).
const executablePath = process.env.E2E_CHROMIUM || undefined;
const webglArgs = process.env.E2E_GPU
  ? ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"]
  : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

export default defineConfig({
  testDir: "tests",
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE,
    trace: "retain-on-failure",
    launchOptions: { args: webglArgs, executablePath },
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, launchOptions: { args: webglArgs, executablePath } },
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], launchOptions: { args: webglArgs, executablePath } },
    },
  ],
  webServer: {
    command: `node scripts/serve-static.mjs --port ${PORT}`,
    url: `${BASE}/en/`,
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
