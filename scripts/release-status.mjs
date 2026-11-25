import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const projectDirectory = realpathSync(resolve(scriptDirectory, ".."));
const workspaceCandidates = [resolve(projectDirectory, ".."), resolve(projectDirectory, "..", "..")];
const workspaceDirectory = workspaceCandidates.find((directory) => existsSync(join(directory, "taiwan-food-safety-local"))) ?? workspaceCandidates[0];

const git = (...args) => {
  try {
    return execFileSync("git", args, {
      cwd: projectDirectory,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch {
    return "";
  }
};

const branch = git("branch", "--show-current") || "（未偵測）";
const head = git("rev-parse", "--short", "HEAD") || "（無提交）";
const base = git("rev-parse", "--short", "origin/main") || "（尚未取得）";
const [ahead = "?", behind = "?"] = (git("rev-list", "--left-right", "--count", "HEAD...origin/main") || "? ?").split(/\s+/);
const changes = git("status", "--porcelain").split(/\r?\n/).filter(Boolean);
const uniqueCommits = git("cherry", "origin/main", "HEAD")
  .split(/\r?\n/)
  .filter((line) => line.startsWith("+ "));
const branchChangesMerged = branch !== "main" && branch !== "master" && ahead !== "0" && uniqueCommits.length === 0;

const projectPackage = JSON.parse(readFileSync(join(projectDirectory, "package.json"), "utf8"));
const previewHtmlPath = join(projectDirectory, "local-preview", "index.html");
const localHtmlPath = join(workspaceDirectory, "taiwan-food-safety-local", "index.html");
const previewBytes = existsSync(previewHtmlPath) ? readFileSync(previewHtmlPath) : null;
const localBytes = existsSync(localHtmlPath) ? readFileSync(localHtmlPath) : null;
const previewHtml = previewBytes?.toString("utf8") ?? "";
const localHtml = localBytes?.toString("utf8") ?? "";
const previewVersion = previewHtml.match(/<meta\s+name="app-version"\s+content="([^"]+)"/i)?.[1] ?? "（未標示）";
const localVersion = localHtml.match(/<meta\s+name="app-version"\s+content="([^"]+)"/i)?.[1] ?? "（未標示）";
const previewMatches = previewVersion === projectPackage.version;
const localMatches = localVersion === projectPackage.version;
const previewParity = Boolean(previewBytes && localBytes && previewBytes.equals(localBytes));

console.log("台灣食安網站更新狀態");
console.log(`  分支：${branch}`);
console.log(`  目前提交：${head}`);
console.log(`  origin/main：${base}`);
console.log(`  相對主線：超前 ${ahead}、落後 ${behind}`);
console.log(`  尚未進入主線的提交：${uniqueCommits.length}`);
console.log(`  未提交項目：${changes.length}`);
console.log(`  版本：Beta source ${previewVersion}／固定預覽 ${localVersion}／Git-ready ${projectPackage.version} ${previewMatches && localMatches ? "✓" : "✗"}`);
console.log(`  Beta source／固定預覽：${previewParity ? "byte parity ✓" : "不同步 ✗"}`);

let nextStep = "先取得最新主線：git fetch origin main";
if (base !== "（尚未取得）") {
  if (branch === "main" || branch === "master") {
    nextStep = "從 origin/main 建立 codex/ 開頭的新分支，再開始修改";
  } else if (branchChangesMerged) {
    nextStep = "目前分支的修改已進入主線；請從最新 origin/main 建立新的 codex/ 分支";
  } else if (behind !== "0") {
    nextStep = "目前分支落後主線；請從最新 origin/main 建立乾淨分支並移入本次修改";
  } else if (!previewMatches || !localMatches) {
    nextStep = "先同步 Beta source、固定預覽與 Git-ready 版版本號";
  } else if (!previewParity) {
    nextStep = "執行 npm run export:local，將 Beta source 匯出為固定預覽";
  } else if (changes.length > 0) {
    nextStep = "執行 npm run release:prepare；通過後確認差異並提交";
  } else {
    nextStep = "若修改已提交，執行 npm run release:preflight 建立候選封裝；通過後才可推送";
  }
}

console.log(`  下一步：${nextStep}`);
