import { defineConfig, devices } from "@playwright/test";

/**
 * Godkännandeprovet körs i en riktig webbläsare mot appen (vite preview) och en lokal Supabase.
 * Miljö: E2E_BASE_URL (standard http://127.0.0.1:4173) och samma Supabase-variabler som röktestet.
 */
export default defineConfig({
  testDir: "tests",
  timeout: 25 * 60_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ["list", { printSteps: true }],
    ["html", { open: "never" }],
  ],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:4173",
    actionTimeout: 30_000,
    locale: "sv-SE",
    timezoneId: "Europe/Stockholm",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    // Kvällen vid färjan spelas också på en mobil, med Mer-menyn och smal skärm.
    { name: "mobil", use: { ...devices["Pixel 7"] }, testMatch: /kvallen-vid-farjan/ },
    // En andra webbläsarmotor (omtestets R5): Nattboken i alla bredder, för alla fyra klaner, i Firefox.
    { name: "firefox", use: { ...devices["Desktop Firefox"] }, testMatch: /nattboken-bredder/ },
  ],
});
