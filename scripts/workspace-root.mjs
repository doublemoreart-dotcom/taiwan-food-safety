import { execFileSync } from "node:child_process";
import { lstatSync, realpathSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

// Only the control layer's main checkout and its direct linked worktrees are supported.
export function resolveWorkspace(projectPath) {
  const project = realpathSync(projectPath);
  const git = (...args) => execFileSync("git", args, { cwd: project, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const top = realpathSync(git("rev-parse", "--show-toplevel"));
  const common = realpathSync(resolve(project, git("rev-parse", "--git-common-dir")));
  const gitDir = realpathSync(resolve(project, git("rev-parse", "--git-dir")));
  const main = dirname(common);
  const root = dirname(main);
  const linkedParent = join(root, "worktrees");
  const isMain = project === main && gitDir === common;
  const isLinked = dirname(project) === linkedParent && dirname(gitDir) === join(common, "worktrees");
  if (top !== project || basename(common) !== ".git" || basename(main) !== "taiwan-food-safety-git-ready" || (!isMain && !isLinked)) {
    throw new Error("不支援的 Git checkout 版型；未執行任何輸出寫入");
  }
  // Reject symlinked paths in all fixed output destinations, including existing files.
  const outputPaths = [
    join(root, "taiwan-food-safety-local"),
    ...["index.html", "README.md", "favicon.ico", "social-preview.png"].map((name) => join(root, "taiwan-food-safety-local", name)),
    ...["taiwan-food-safety-local.zip", "taiwan-food-safety-git-ready.zip", "taiwan-food-safety-release.json"].map((name) => join(root, name)),
  ];
  for (const path of outputPaths) {
    try {
      if (lstatSync(path).isSymbolicLink()) throw new Error(`輸出路徑不可為符號連結：${path}`);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  return root;
}
