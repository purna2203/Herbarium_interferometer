const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.resolve(__dirname, "..");

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`VALIDATION FAILED: ${msg}`);
  }
}

function collectJsFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectJsFiles(full, out);
    else if (entry.name.endsWith(".js")) out.push(full);
  }
  return out;
}

function main() {
  const htmlPath = path.join(root, "index.html");
  const cssPath = path.join(root, "style.css");
  const scriptPath = path.join(root, "script.js");

  assert(fs.existsSync(htmlPath), "index.html missing");
  assert(fs.existsSync(cssPath), "style.css missing");
  assert(fs.existsSync(scriptPath), "script.js missing");

  const html = fs.readFileSync(htmlPath, "utf8");
  const css = fs.readFileSync(cssPath, "utf8");
  const readmePath = path.join(root, "README.md");
  const auditPath = path.join(root, "docs", "AUDIT.md");
  assert(fs.existsSync(readmePath) && fs.readFileSync(readmePath, "utf8").length > 200, "README.md missing or incomplete");
  assert(fs.existsSync(auditPath), "docs/AUDIT.md missing");
  assert(html.includes("<canvas"), "index.html missing canvas element");
  assert(html.includes("style.css"), "index.html missing style.css link");
  assert(css.length > 100, "style.css appears empty");
  const openBraces = (css.match(/\{/g) || []).length;
  const closeBraces = (css.match(/\}/g) || []).length;
  assert(openBraces === closeBraces, `Unbalanced CSS braces: ${openBraces} { vs ${closeBraces} }`);

  // Validate every referenced local script exists and passes node --check
  const scriptTags = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
  assert(scriptTags.length > 0, "index.html references no scripts");
  for (const src of scriptTags) {
    if (src.startsWith("http")) continue;
    const full = path.join(root, src);
    assert(fs.existsSync(full), `Missing script referenced in index.html: ${src}`);
  }

  // Syntax check all JS files in root and js/
  const jsFiles = [scriptPath, ...collectJsFiles(path.join(root, "js"))];
  for (const file of jsFiles) {
    execFileSync(process.execPath, ["--check", file], { stdio: "inherit" });
  }

  // Verify every getElementById("...") in script.js & js/ exists in index.html
  const idMatches = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const combinedJs = jsFiles.map((f) => fs.readFileSync(f, "utf8")).join("\n");
  const referencedIds = [...combinedJs.matchAll(/getElementById\("([^"]+)"\)/g)].map((m) => m[1]);
  for (const id of referencedIds) {
    assert(idMatches.has(id), `DOM id "#${id}" referenced in JS but missing from index.html`);
  }

  console.log(`Validation passed: ${scriptTags.length} scripts, ${jsFiles.length} JS files syntax-checked, ${referencedIds.length} DOM IDs verified.`);
}

main();
