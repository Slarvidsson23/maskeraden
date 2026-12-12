// Skriver manusinventeringen till docs/manusinventering.md (korrigeringsplanen 12 december). Kör: pnpm manus
import { writeFileSync } from "node:fs";
import { manusMarkdown, STORIES } from "../../packages/content/src/index.ts";

writeFileSync(new URL("../../docs/manusinventering.md", import.meta.url), manusMarkdown(STORIES) + "\n");
console.log("docs/manusinventering.md skriven.");
