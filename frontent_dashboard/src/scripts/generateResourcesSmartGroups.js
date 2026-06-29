// scripts/generate-resources.js
// Node script (plain JS) -> run before next build
// Scans src/app (or app/) for files that contain resources_datas_meta and extracts uuid.
// Generates src/resources.generated.ts with a mapping uuid -> import path (string).

const fs = require("fs");
const path = require("path");

const APP_DIR = path.resolve(process.cwd(), "app"); // or "src/app" if you have src/
const OUT_FILE = path.resolve(process.cwd(), "src/resources.generated.ts"); // make sure src/ exists

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const META_BLOCK_RE = /export\s+const\s+resources_datas_meta\s*=\s*{[\s\S]*?};/gmi;

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir, { withFileTypes: true });
  list.forEach((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walk(full));
    } else if (/\.tsx?$/.test(entry.name)) {
      results.push(full);
    }
  });
  return results;
}

function toImportPath(fileFullPath) {
  // Convert absolute path to a path that next's import() can consume.
  // Adjust depending on your TS path aliases. Here we use "@/app/..." when src/ exists.
  // If your project uses "src" folder, we map to '@/app/...'
  // If app/ is at project root (no src), use "./app/..."
  const projectRoot = process.cwd();
  const rel = path.relative(path.join(projectRoot, "src"), fileFullPath); // try src/
  if (!rel.startsWith("..") && !path.isAbsolute(rel)) {
    // file is under src/
    const p = rel.replace(/\\/g, "/").replace(/\.tsx?$/, "");
    return `@/${p}`;
  } else {
    // fallback: compute relative from project root
    const rel2 = path.relative(projectRoot, fileFullPath).replace(/\\/g, "/").replace(/\.tsx?$/, "");
    return `./${rel2}`;
  }
}

function generate() {
  if (!fs.existsSync(APP_DIR)) {
    console.error(`App directory not found: ${APP_DIR}`);
    process.exit(1);
  }
  const files = walk(APP_DIR);
  const map = {};

  files.forEach((file) => {
    const content = fs.readFileSync(file, "utf8");
    const metaMatch = content.match(META_BLOCK_RE);
    if (metaMatch && metaMatch.length) {
      // Find first uuid in that meta block
      const block = metaMatch[0];
      const uuidMatch = block.match(UUID_RE);
      if (uuidMatch) {
        const uuid = uuidMatch[0];
        // compute import path for the module (we assume component is in same file)
        // We will import the file itself (the component default export should be present in same file)
        const importPath = toImportPath(file);
        map[uuid] = importPath;
      }
    }
  });

  const header = `// Auto-generated file — do not edit directly.\n// Run: node scripts/generate-resources.js\n\n`;
  const body = `export const resourcesGeneratedMap: Record<string, string> = ${JSON.stringify(map, null, 2)} as const;\n`;
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, header + body, "utf8");
  console.log(`Generated ${OUT_FILE} (${Object.keys(map).length} entries).`);
}

generate();
