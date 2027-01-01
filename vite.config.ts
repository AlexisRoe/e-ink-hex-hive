/// <reference types="vitest/config" />
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const isTest = process.env.VITEST === "true";
const APP_TITLE = "Hive";

function gitCommit(): string {
  const ciSha = process.env.WORKERS_CI_COMMIT_SHA ?? process.env.GITHUB_SHA;
  if (ciSha) return ciSha;
  try {
    return execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return "unknown";
  }
}

const pkg = JSON.parse(readFileSync(resolve(import.meta.dirname, "package.json"), "utf8")) as {
  version: string;
  repository: { url: string };
};
const buildInfo = {
  title: APP_TITLE,
  version: pkg.version,
  commit: gitCommit(),
  builtAt: new Date().toISOString(),
  repository: pkg.repository.url.replace(/^git\+/, "").replace(/\.git$/, ""),
};

/** Writes version.json, so that the running version can be read without a browser. */
function versionFile(): Plugin {
  const { version, commit, builtAt } = buildInfo;

  return {
    name: "version-file",
    apply: "build",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: `${JSON.stringify({ version, commit, builtAt }, null, 2)}\n`,
      });
    },
  };
}

export default defineConfig({
  define: {
    __BUILD_INFO__: JSON.stringify(buildInfo),
  },
  plugins: [
    react(),
    versionFile(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false,
      includeAssets: ["favicon.ico", "icons/*.png"],
      manifest: {
        name: APP_TITLE,
        short_name: "Hive",
        description: "Hive for two players on one e-ink tablet. Works offline.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "landscape",
        background_color: "#ffffff",
        theme_color: "#ffffff",
        icons: [
          { src: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          {
            src: "/icons/maskable-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: "/icons/maskable-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // Without json: version.json must always come from the network.
        globPatterns: ["**/*.{js,css,html,ico,png,woff2}"],
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/version\.json$/],
        cleanupOutdatedCaches: true,
        inlineWorkboxRuntime: true,
        skipWaiting: true,
        clientsClaim: true,
        runtimeCaching: [],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "src"),
      ...(isTest
        ? {
            "virtual:pwa-register/react": resolve(
              import.meta.dirname,
              "src/test/pwa-register.stub.ts",
            ),
          }
        : {}),
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    css: false,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/test/**", "src/main.tsx", "src/**/*.types.ts"],
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 70 },
    },
  },
});
