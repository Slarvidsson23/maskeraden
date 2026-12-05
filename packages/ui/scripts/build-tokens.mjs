// Genererar CSS-variabler från designsystemets tokens.json.
// Källan är designsystemet "Maskeraden – designsystem". Kör: pnpm tokens
// Med --check avslutas skriptet med fel om den genererade filen inte är aktuell (används i CI).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "../src/tokens.json");
const out = join(here, "../src/tokens.gen.css");
const t = JSON.parse(readFileSync(src, "utf8"));

const themes = t.color.themes.map((x) => x.id);
const [primary] = themes;
const lines = (theme) =>
  t.color.tokens.map((tok) => {
    const v = typeof tok.value === "string" ? tok.value : (tok.value[theme] ?? tok.value[primary]);
    return `  --${tok.name}: ${v};`;
  });

const fam = Object.entries(t.type.families).map(([k, v]) => `  --font-${k}: ${v};`);
const flat = (family) => (family?.tokens ?? []).map((tok) => `  --${tok.name}: ${tok.value};`);

const styles = t.type.groups.flatMap((g) =>
  g.styles.map((s) => {
    const decl = [
      `font-family: var(--font-${g.family})`,
      `font-size: ${s.fontSize}`,
      `line-height: ${s.lineHeight}`,
      `font-weight: ${s.fontWeight}`,
      s.fontStyle ? `font-style: ${s.fontStyle}` : null,
      s.letterSpacing ? `letter-spacing: ${s.letterSpacing}` : null,
      s.name === "ui-overline" ? "text-transform: uppercase" : null,
    ].filter(Boolean);
    return `.t-${s.name} { ${decl.join("; ")}; }`;
  }),
);

const css = `/* Maskeraden – genererat från tokens.json av scripts/build-tokens.mjs. Redigera inte för hand. */
:root,
[data-theme="${primary}"] {
  color-scheme: dark;
${lines(primary).join("\n")}
${fam.join("\n")}
${flat(t.spacing).join("\n")}
${flat(t.radius).join("\n")}
${flat(t.shadow).join("\n")}
}
${themes
  .slice(1)
  .map((th) => `\n[data-theme="${th}"] {\n  color-scheme: light;\n${lines(th).join("\n")}\n}`)
  .join("\n")}

${styles.join("\n")}
`;

if (process.argv.includes("--check")) {
  const current = readFileSync(out, "utf8");
  if (current !== css) {
    console.error("tokens.gen.css är inte aktuell. Kör: pnpm tokens");
    process.exit(1);
  }
  console.log("tokens.gen.css är aktuell");
} else {
  writeFileSync(out, css);
  console.log(`Skrev ${out}`);
}
