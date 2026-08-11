Sacks Prime Analyzer v5.4 Clean Build

這是完整重建版，不是從舊版覆寫拼接。

重要：
1. GitHub Repository 先刪除舊網站檔案，再上傳本資料夾內容。
2. v5.4 不使用 Firebase Authentication。
3. v5.4 使用新的 analysis-worker-v54.js，不再使用舊 worker.js。
4. Service Worker 會主動刪除所有舊 cache。
5. app.js / CSS / Worker / Manifest 全部帶 v5.4 cache-busting。

應保留的網站檔案：
- index.html
- app.js
- styles.css
- analysis-worker-v54.js
- service-worker.js
- manifest.webmanifest
- icon.svg
- .nojekyll
- README.txt

請刪除舊的：
- worker.js
- 舊版 app.js / index.html / styles.css / manifest / service-worker
- 任何 v5.0~v5.3 不再需要的檔案

Realtime Database Rules（私人模式）：
{
  "rules": {
    "rooms": {
      "$roomId": {
        ".read": true,
        ".write": true
      }
    }
  }
}
