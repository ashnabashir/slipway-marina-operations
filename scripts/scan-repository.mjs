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
const ignored = new Set([
  "node_modules",
  "dist",
  "coverage",
  ".git",
]);
const textExtensions =
  new Set([
    ".ts",
    ".tsx",
    ".js",
    ".mjs",
    ".json",
    ".md",
    ".css",
    ".html",
    ".yml",
    ".yaml",
  ]);
const rules = [
  [
    "private key",
    /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
  ],
  [
    "cloud access key",
    /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g,
  ],
  [
    "GitHub token",
    /\bgh[ps]_[A-Za-z0-9]{30,}\b/g,
  ],
  [
    "JWT-like token",
    /\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  ],
  [
    "credential URL",
    /https?:\/\/[^/\s:@]+:[^/\s@]+@/g,
  ],
  [
    "non-fictional email",
    /\b[A-Z0-9._%+-]+@(?!example\.invalid\b|example\.com\b)[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  ],
];

async function walk(
  dir,
) {
  const found = [];
  for (const entry of await readdir(
    dir,
    {
      withFileTypes: true,
    },
  )) {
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
      found.push(
        ...(await walk(
          path,
        )),
      );
    else if (
      textExtensions.has(
        extname(
          entry.name,
        ),
      ) ||
      entry.name.startsWith(
        ".",
      )
    )
      found.push(path);
  }
  return found;
}

const findings = [];
for (const path of await walk(
  root,
)) {
  if (
    relative(
      root,
      path,
    ) ===
      "scripts\\scan-repository.mjs" ||
    relative(
      root,
      path,
    ) ===
      "scripts/scan-repository.mjs"
  )
    continue;
  const content =
    await readFile(
      path,
      "utf8",
    );
  for (const [
    label,
    pattern,
  ] of rules) {
    pattern.lastIndex = 0;
    for (const match of content.matchAll(
      pattern,
    )) {
      const line =
        content
          .slice(
            0,
            match.index,
          )
          .split(
            /\r?\n/,
          ).length;
      findings.push(
        `${relative(root, path)}:${line} — ${label}`,
      );
    }
  }
}

if (findings.length) {
  console.error(
    `Repository scan found ${findings.length} potential issue(s):`,
  );
  findings.forEach(
    (finding) =>
      console.error(
        `- ${finding}`,
      ),
  );
  process.exitCode = 1;
} else {
  console.log(
    "Repository scan passed: no configured secret or non-fictional-email patterns found.",
  );
}
