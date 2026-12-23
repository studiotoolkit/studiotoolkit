// Runs every package's test suite and writes the results to
// src/data/package-stats.json, which the landing page cards display.
// The site is static, so the counts are captured here, not in the browser.
//
// Usage: pnpm --filter colors update-stats
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const playground = resolve(import.meta.dirname, "..");
const packagesDir = resolve(playground, "../packages");
const readJson = (path) => JSON.parse(readFileSync(path, "utf-8"));

const packages = readJson(join(playground, "src/data/packages.json"));
const tmp = mkdtempSync(join(tmpdir(), "package-stats-"));
const stats = {};

try {
  for (const { name, directory } of packages) {
    const cwd = join(packagesDir, directory);
    const outputFile = join(tmp, `${directory}.json`);
    const run = spawnSync(
      "pnpm",
      ["exec", "vitest", "run", "--reporter=json", `--outputFile=${outputFile}`],
      { cwd, stdio: ["ignore", "ignore", "inherit"] },
    );
    if (run.error) throw run.error;

    // A failing suite still produces a report, and its real counts are kept.
    const report = readJson(outputFile);
    stats[name] = {
      version: readJson(join(cwd, "package.json")).version,
      testsPassed: report.numPassedTests,
      testsTotal: report.numTotalTests,
    };
    console.log(
      `${name}: ${report.numPassedTests}/${report.numTotalTests} tests passed`,
    );
    if (run.status !== 0) process.exitCode = 1;
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

writeFileSync(
  join(playground, "src/data/package-stats.json"),
  JSON.stringify(stats, null, 2) + "\n",
);
