import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveWorkspace } from "../scripts/workspace-root.mjs";

const source = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const run = (cwd, command, args) => spawnSync(command, args, { cwd, encoding: "utf8" });

test("controlled checkout and worktree resist preview directory collision and unsafe layouts", () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "tfs-workspace-test-")));
  const main = join(root, "taiwan-food-safety-git-ready");
  const worktree = join(root, "worktrees", "candidate");
  const local = join(root, "taiwan-food-safety-local");
  const decoy = join(root, "worktrees", "taiwan-food-safety-local");
  try {
    mkdirSync(main, { recursive: true });
    mkdirSync(local, { recursive: true });
    mkdirSync(decoy, { recursive: true });
    for (const name of ["scripts", "app", "local-preview", "package.json", "package-lock.json"]) cpSync(join(source, name), join(main, name), { recursive: true });
    const html = readFileSync(join(main, "local-preview", "index.html"));
    writeFileSync(join(local, "index.html"), html);
    writeFileSync(join(local, "README.md"), "fixture local readme\n");
    writeFileSync(join(decoy, "index.html"), "decoy must remain unchanged\n");
    writeFileSync(join(decoy, "README.md"), "decoy readme\n");
    execFileSync("git", ["init", "-q"], { cwd: main });
    execFileSync("git", ["add", "scripts", "app", "local-preview", "package.json", "package-lock.json"], { cwd: main });
    execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "fixture"], { cwd: main });
    execFileSync("git", ["worktree", "add", "-qb", "fixture", worktree], { cwd: main });

    for (const project of [main, worktree]) {
      assert.equal(resolveWorkspace(project), root);
      assert.equal(run(project, "node", ["scripts/update-release.mjs", "--check"]).status, 0);
      writeFileSync(join(local, "index.html"), "temporary drift\n");
      const drift = run(project, "npm", ["run", "check"]);
      assert.notEqual(drift.status, 0);
      assert.match(drift.stderr, /不同步/);
      assert.doesNotMatch(drift.stdout, /> taiwan-food-safety-governance@[^\n]+ (?:lint|test|clean:build)/);
      assert.equal(run(project, "node", ["scripts/update-release.mjs", "--export"]).status, 0);
      assert.deepEqual(readFileSync(join(local, "index.html")), html);
      const packaged = run(project, "node", ["scripts/update-release.mjs", "--package"]);
      assert.equal(packaged.status, 0, packaged.stderr);
      assert.ok(existsSync(join(root, "taiwan-food-safety-local.zip")));
      assert.ok(existsSync(join(root, "taiwan-food-safety-git-ready.zip")));
      assert.ok(existsSync(join(root, "taiwan-food-safety-release.json")));
      assert.deepEqual(execFileSync("unzip", ["-p", join(root, "taiwan-food-safety-local.zip"), "index.html"]), html);
      assert.equal(readFileSync(join(decoy, "index.html"), "utf8"), "decoy must remain unchanged\n");
      assert.equal(readFileSync(join(decoy, "README.md"), "utf8"), "decoy readme\n");
      assert.equal(existsSync(join(root, "worktrees", "taiwan-food-safety-local.zip")), false);
    }

    const unknown = join(root, "unknown");
    execFileSync("git", ["worktree", "add", "-qb", "unknown", unknown], { cwd: main });
    assert.throws(() => resolveWorkspace(unknown), /不支援/);
    assert.notEqual(run(unknown, "node", ["scripts/update-release.mjs", "--export"]).status, 0);
    assert.deepEqual(readFileSync(join(local, "index.html")), html);
    rmSync(join(local, "index.html"));
    symlinkSync(join(decoy, "index.html"), join(local, "index.html"));
    assert.throws(() => resolveWorkspace(worktree), /符號連結/);
    assert.notEqual(run(worktree, "node", ["scripts/update-release.mjs", "--export"]).status, 0);
    assert.equal(readFileSync(join(decoy, "index.html"), "utf8"), "decoy must remain unchanged\n");
    rmSync(join(local, "index.html"));
    rmSync(local, { recursive: true, force: true });
    symlinkSync(decoy, local);
    assert.throws(() => resolveWorkspace(worktree), /符號連結/);
    assert.notEqual(run(worktree, "node", ["scripts/update-release.mjs", "--package"]).status, 0);
    assert.equal(readFileSync(join(decoy, "index.html"), "utf8"), "decoy must remain unchanged\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
