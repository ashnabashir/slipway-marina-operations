import {
  readdir,
  readFile,
} from "node:fs/promises";
import {
  extname,
  join,
  relative,
} from "node:path";

const root = new URL(
  "..",
  import.meta.url,
).pathname.replace(
  /^\/([A-Z]:)/,
  "$1",
);
const included = new Set(
  [
    ".ts",
    ".tsx",
    ".css",
    ".md",
    ".mjs",
    ".json",
    ".html",
  ],
);
const ignored = new Set([
  "node_modules",
  "dist",
  "coverage",
  ".git",
]);

async function files(
  dir,
) {
  const entries =
    await readdir(dir, {
      withFileTypes: true,
    });
  const output = [];
  for (const entry of entries) {
    if (
      ignored.has(
        entry.name,
      ) ||
      entry.name ===
        "package-lock.json"
    )
      continue;
    const path = join(
      dir,
      entry.name,
    );
    if (
      entry.isDirectory()
    )
      output.push(
        ...(await files(
          path,
        )),
      );
    else if (
      included.has(
        extname(
          entry.name,
        ),
      ) ||
      entry.name ===
        ".gitignore"
    )
      output.push(path);
  }
  return output;
}

const categories =
  new Map();
let total = 0;
let sampleLines = 0;
for (const path of await files(
  root,
)) {
  const content =
    await readFile(
      path,
      "utf8",
    );
  const lines = content
    .split(/\r?\n/)
    .filter(
      (line) =>
        line.trim() &&
        !line
          .trim()
          .startsWith(
            "//",
          ),
    ).length;
  const rel = relative(
    root,
    path,
  );
  const category =
    rel.startsWith("src")
      ? "application/tests"
      : rel.startsWith(
            "docs",
          )
        ? "documentation"
        : rel.startsWith(
              "scripts",
            )
          ? "tooling"
          : "configuration";
  categories.set(
    category,
    (categories.get(
      category,
    ) ?? 0) + lines,
  );
  if (
    rel ===
      "src\\seed.ts" ||
    rel === "src/seed.ts"
  )
    sampleLines += lines;
  total += lines;
}

console.log(
  "Slipway first-party nonblank LOC",
);
for (const [
  category,
  lines,
] of categories)
  console.log(
    `${category.padEnd(20)} ${String(lines).padStart(7)}`,
  );
console.log(
  `${"TOTAL".padEnd(20)} ${String(total).padStart(7)}`,
);
console.log(
  `${"SAMPLE DATA".padEnd(20)} ${String(sampleLines).padStart(7)} (${((sampleLines / total) * 100).toFixed(2)}%)`,
);
