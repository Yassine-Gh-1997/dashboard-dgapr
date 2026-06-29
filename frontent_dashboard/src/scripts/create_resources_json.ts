import fs from "fs";
import path from "path";

type ResourceMeta = {
  uuid: string;
  name: string;
  types: "page" | "component" | "sharedComponent";
  path?: string;
  is_public: boolean;
  resource_order?: number;
  groups: string[];
  components?: string[];
};

const ROOT_DIR = path.join(process.cwd(), "app");
const OUTPUT_FILE = path.join(process.cwd(), "resources.json");

function scanFiles(dir: string): string[] {
  let results: string[] = [];
  fs.readdirSync(dir).forEach((file) => {
    const filepath = path.join(dir, file);
    const stat = fs.statSync(filepath);
    if (stat.isDirectory()) {
      results = results.concat(scanFiles(filepath));
    } else if (file.endsWith(".tsx") || file.endsWith(".ts")) {
      results.push(filepath);
    }
  });
  return results;
}

function extractMeta(fileContent: string): ResourceMeta | null {
  const regex =
    /export\s+const\s+resources_datas_meta\s*=\s*({[\s\S]*?});/m;
  const match = fileContent.match(regex);
  if (!match) return null;

  try {
    const meta: ResourceMeta = eval(`(${match[1]})`);
    return meta;
  } catch (err) {
    console.error("❌ Error parsing resources_datas_meta:", err);
    return null;
  }
}

function buildGroups(metas: ResourceMeta[]) {
  const set = new Set<string>();
  metas.forEach((m) => m.groups.forEach((g) => set.add(g)));
  return Array.from(set).map((g) => ({
    name: g,
    description:
      g === "Admins"
        ? "Admin users with full access"
        : g === "Guests"
        ? "Guest users with read-only access"
        : `${g} group`,
  }));
}

function main() {
  const files = scanFiles(ROOT_DIR);
  const metas: ResourceMeta[] = [];

  files.forEach((file) => {
    const content = fs.readFileSync(file, "utf8");
    const meta = extractMeta(content);
    if (meta) metas.push(meta);
  });

  // تأكد أن كل resource عنده resource_order
  metas.forEach((m) => {
    if (typeof m.resource_order !== "number") {
      m.resource_order = 0;
    }
  });

  const groups = buildGroups(metas);

  const output = { resources: metas, groups };

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2));
  console.log(`✅ Generated ${OUTPUT_FILE}`);
}

main();
