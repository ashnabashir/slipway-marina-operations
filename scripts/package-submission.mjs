import {
  cp,
  mkdir,
  readdir,
  rm,
  stat,
} from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { join, relative } from "node:path";

const root = new URL(
  "..",
  import.meta.url,
).pathname.replace(
  /^\/([A-Z]:)/,
  "$1",
);
const outputDirectory = join(root, "artifacts");
const outputPath = join(root, "..", "slipway-submission.zip");
const stagingRoot = join(
  outputDirectory,
  ".staging",
);
const stagingPath = join(
  stagingRoot,
  "slipway",
);
const ignored = new Set([
  "node_modules",
  "dist",
  "coverage",
  "artifacts",
]);
const workspaceOnlyDirectories = new Set([
  ".vscode",
  ".cursor",
  ".codex",
]);
await rm(stagingRoot, {
  recursive: true,
  force: true,
});
await mkdir(
  stagingPath,
  {
    recursive: true,
  },
);
for (const entry of await readdir(
  root,
  {
    withFileTypes: true,
  },
)) {
  if (
    ignored.has(
      entry.name,
    )
  )
    continue;
  await cp(
    join(
      root,
      entry.name,
    ),
    join(
      stagingPath,
      entry.name,
    ),
    {
      recursive: true,
      filter: (source) => {
        const segments = relative(root, source).split(/[\\/]/);
        return (
          !source.endsWith(".keep") &&
          !segments.some((segment) =>
            workspaceOnlyDirectories.has(segment),
          )
        );
      },
    },
  );
}
await rm(outputPath, {
  force: true,
});
if (
  process.platform ===
  "win32"
) {
  execFileSync(
    "tar.exe",
    [
      "-a",
      "-c",
      "-f",
      outputPath,
      "-C",
      stagingRoot,
      "slipway",
    ],
    { stdio: "inherit" },
  );
} else {
  execFileSync(
    "zip",
    [
      "-qr",
      outputPath,
      "slipway",
    ],
    {
      cwd: stagingRoot,
      stdio: "inherit",
    },
  );
}
const { size } =
  await stat(outputPath);
await rm(stagingRoot, {
  recursive: true,
  force: true,
});
console.log(
  `Created ${outputPath} (${size.toLocaleString()} bytes), including .git and excluding dependencies/build output.`,
);
