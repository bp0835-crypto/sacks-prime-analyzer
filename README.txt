Sacks Prime Analyzer v5.3 Private Collaborative

本版改為「免 Firebase Authentication」私人協作模式。

主要變更：
- 移除匿名登入
- 不再出現 Firebase Authentication 登入失敗
- 每台裝置使用瀏覽器本機產生的 private client ID
- 6 位房間碼
- 在線成員
- 公式即時同步
- 即時聊天室
- 最近約 200 則聊天訊息
- 保留 Sacks 螺旋、曲線分析、多公式比較、SPA/CSV/PNG

必要 Realtime Database Rules（私人測試模式）：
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

注意：
這不是公開服務用的安全設定。任何能存取 Firebase Database 且知道路徑的人理論上都可讀寫 rooms。
適合目前少數人私人使用。

更新 GitHub Pages：
解壓後把網站檔案覆蓋上傳到 repository 根目錄，Commit 後等待 Pages 部署。
若仍看到舊版，清除網站資料 / Service Worker 快取後重新載入。
