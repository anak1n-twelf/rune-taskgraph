// Verifies the root package.json that makes `opencode plugin add` work.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fail = (message) => {
  console.error("package check: " + message);
  process.exit(1);
};
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

let pkg;
try {
  pkg = JSON.parse(read("package.json"));
} catch (error) {
  fail("package.json: " + error.message);
}

const manifest = read("taskgraph/plugin.toml");
const version = (/^version = "([^"]+)"/m.exec(manifest) || [])[1];
if (!version) fail("taskgraph/plugin.toml has no version");
if (pkg.version !== version) fail("package.json version " + pkg.version + " differs from plugin.toml " + version);
if (pkg.name !== "rune-taskgraph") fail("package.json name is not rune-taskgraph");
if (pkg.type === "module") fail("package.json must not set type module: the plugin files are CommonJS");

const exports = pkg.exports || {};
const gui = exports["./gui-experimental"];
if (typeof gui !== "string" || !gui) fail("exports[\"./gui-experimental\"] is missing");
if (path.basename(gui) !== "plugin.toml") fail("exports[\"./gui-experimental\"] does not point to plugin.toml: " + gui);
if (!fs.existsSync(path.resolve(root, gui))) fail("exports[\"./gui-experimental\"] target is missing: " + gui);
for (const [key, target] of Object.entries(exports)) {
  if (typeof target === "string" && !fs.existsSync(path.resolve(root, target))) {
    fail("exports[" + key + "] target is missing: " + target);
  }
}

if (!Array.isArray(pkg.files) || pkg.files.length === 0) fail("package.json has no files list");
const patterns = pkg.files;
const covered = (file) => patterns.some((pattern) => {
  if (pattern === file) return true;
  if (pattern.endsWith("/")) return file.startsWith(pattern);
  if (file.startsWith(pattern + "/")) return true;
  if (!pattern.includes("*")) return false;
  const regex = new RegExp("^" + pattern.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[^/]*") + "$");
  return regex.test(file);
});
const required = ["taskgraph/plugin.toml", "taskgraph/LICENSE", "taskgraph/locales/en.json", "taskgraph/locales/es.json"];
for (const name of fs.readdirSync(path.join(root, "taskgraph"))) {
  if (name.endsWith(".js")) required.push("taskgraph/" + name);
}
for (const file of required) {
  if (!fs.existsSync(path.join(root, file))) fail("runtime file is missing: " + file);
  if (!covered(file)) fail("runtime file is not in package.json files: " + file);
}
for (const file of ["README.md", "taskgraph/README.md", "taskgraph/README.es.md", "taskgraph/CHANGELOG.md"]) {
  if (!fs.existsSync(path.join(root, file))) fail("expected documentation is missing: " + file);
}

console.log("package check: ok (" + pkg.name + " " + pkg.version + ")");
