import { readdir, readFile } from "node:fs/promises";
import { extname, join, relative, sep } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(
  /^\/([A-Z]:)/,
  "$1",
);
const sourceRoot = join(root, "src");
const productExtensions = new Set([".ts", ".tsx", ".css"]);
const excludedNames = new Set(["seed.ts"]);
const minimumProductLines = 22_000;
const maximumProductLines = 24_000;

async function sourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const output = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "generated") output.push(...(await sourceFiles(path)));
    } else if (productExtensions.has(extname(entry.name))) {
      output.push(path);
    }
  }
  return output;
}

function isTest(relativePath) {
  const parts = relativePath.split(/[\\/]/);
  return (
    parts.includes("test") ||
    /\.test\.[^.]+$/.test(relativePath) ||
    /\.spec\.[^.]+$/.test(relativePath)
  );
}

function isProduct(relativePath) {
  const parts = relativePath.split(/[\\/]/);
  return (
    !isTest(relativePath) &&
    !excludedNames.has(parts.at(-1)) &&
    !parts.includes("generated") &&
    !parts.includes("seeds")
  );
}

function nonblankLines(content) {
  return content.split(/\r?\n/).filter((line) => line.trim().length > 0).length;
}

const records = [];
for (const path of await sourceFiles(sourceRoot)) {
  const relativePath = relative(root, path);
  records.push({
    path: relativePath.split(sep).join("/"),
    lines: nonblankLines(await readFile(path, "utf8")),
    product: isProduct(relativePath),
    test: isTest(relativePath),
  });
}

const product = records.filter((record) => record.product);
const tests = records.filter((record) => record.test);
const excluded = records.filter((record) => !record.product && !record.test);
const productLines = product.reduce((sum, record) => sum + record.lines, 0);
const testLines = tests.reduce((sum, record) => sum + record.lines, 0);
const excludedLines = excluded.reduce((sum, record) => sum + record.lines, 0);

console.log("Slipway product-only nonblank LOC");
console.log(`${"PRODUCT".padEnd(20)} ${String(productLines).padStart(7)}`);
console.log(
  `${"TESTS".padEnd(20)} ${String(testLines).padStart(7)} (excluded)`,
);
console.log(
  `${"SEEDS/GENERATED".padEnd(20)} ${String(excludedLines).padStart(7)} (excluded)`,
);
console.log("\nLargest product files");
for (const record of [...product]
  .sort((a, b) => b.lines - a.lines)
  .slice(0, 12)) {
  console.log(`${String(record.lines).padStart(7)}  ${record.path}`);
}

const inRange =
  productLines >= minimumProductLines && productLines <= maximumProductLines;
console.log(
  `\nGate ${minimumProductLines.toLocaleString()}–${maximumProductLines.toLocaleString()}: ${inRange ? "PASS" : "FAIL"}`,
);
if (process.argv.includes("--check") && !inRange) process.exitCode = 1;
