import {
  access,
  readFile,
} from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const root = new URL(
  "..",
  import.meta.url,
).pathname.replace(
  /^\/([A-Z]:)/,
  "$1",
);
const required = [
  "README.md",
  "LICENSE",
  "docs/ARCHITECTURE.md",
  "docs/DATA-MODEL.md",
  "docs/INTERVIEW-TALKING-POINTS.md",
  "docs/OWNERSHIP-DECLARATION.md",
  "docs/SECURITY-SUBMISSION-CHECKLIST.md",
  "scripts/count-loc.mjs",
  "scripts/scan-repository.mjs",
  ".gitignore",
];

const failures = [];
for (const file of required) {
  try {
    await access(
      join(root, file),
    );
  } catch {
    failures.push(
      `Missing required file: ${file}`,
    );
  }
}

try {
  const ignore =
    await readFile(
      join(
        root,
        ".gitignore",
      ),
      "utf8",
    );
  for (const value of [
    "node_modules",
    "dist",
    "coverage",
  ]) {
    if (
      !ignore.includes(
        value,
      )
    )
      failures.push(
        `.gitignore does not exclude ${value}`,
      );
  }
} catch {
  /* already reported */
}

try {
  const remotes =
    execFileSync(
      "git",
      ["remote", "-v"],
      {
        cwd: root,
        encoding: "utf8",
      },
    ).trim();
  if (
    /https?:\/\/[^/\s:@]+:[^/\s@]+@/.test(
      remotes,
    )
  )
    failures.push(
      "Git remote contains embedded credentials.",
    );
} catch {
  failures.push(
    "Git repository is not initialized or git is unavailable.",
  );
}

try {
  const tracked =
    execFileSync(
      "git",
      ["ls-files"],
      {
        cwd: root,
        encoding: "utf8",
      },
    );
  if (
    /(^|\/)(node_modules|dist|coverage)(\/|$)/m.test(
      tracked,
    )
  )
    failures.push(
      "Generated or dependency output is tracked by git.",
    );
} catch {
  /* repository failure already reported */
}

if (failures.length) {
  console.error(
    "Repository verification failed:",
  );
  failures.forEach(
    (failure) =>
      console.error(
        `- ${failure}`,
      ),
  );
  process.exitCode = 1;
} else {
  console.log(
    "Repository verification passed: required files, ignores, tracked files, and remotes are safe.",
  );
}
