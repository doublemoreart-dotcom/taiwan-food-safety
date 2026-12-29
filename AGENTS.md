# 台灣食安專案協作規則

## 開發與授權

- 依中央治理 `WORKFLOW.md` 第 2.5 與 2.6 節工作。同一時間由 Claude 或 Codex 一方修改，另一方負責合併前複查。合併前保留測試結果和未驗證項目。
- 以本 Repo 在 GitHub 上的 `main` 為開發基準。開工前確認 Git 狀態及未合併 PR，有不明的本機變更、未推送提交或他方工作時先釐清。需要還原時先備份本機獨有內容。
- 使用者在對話中明確交付的開發範圍可包含修改、測試、commit、推送非發布分支與開 PR。授權限當次工作，直接以使用者指示為準。
- 保留版控中的 `local-preview/index.html` 與固定預覽產物的既有界線。涉及產品內容時依 [README.md](README.md) 驗證網站與本機單檔版。

## 發布

- 本 Repo 的 `main` 直接透過 GitHub Pages 發布到 <https://dinopeng.com/taiwan-food-safety/>。合併等同上線，合併及手動觸發部署各須使用者當次明確同意。
- 從功能分支開 PR，依 [RELEASE-SAFETY.md](RELEASE-SAFETY.md) 執行必要檢查。正式站回退使用 Revert PR。
- `dinopeng-com` 的共用入口已停用。發布與回退均在本 Repo 進行，網域與 Pages 設定依共用規則另行核准。
