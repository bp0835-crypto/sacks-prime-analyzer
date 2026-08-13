Sacks Prime Analyzer v5.6.1 Hotfix

核心修正：
- 移除 app.js 頂層 Firebase 靜態 import
- Firebase 改成動態 import / 延後初始化
- Sacks 繪圖、曲線分析、多公式比較會先啟動
- 即使 Firebase CDN / 網路失敗，主程式仍可正常使用
- Firebase 失敗時只影響協作與聊天室
- 協作按鈕會在需要時重新嘗試 Firebase
- 新 client key：sacks-v561-client-id

聊天室：
- 保留 v5.6 ChatFix
- 多訊息同步
- server timestamp + client timestamp
- 送出錯誤顯示
- 最近 200 則

快取：
- 全新 sacks-v5-6-1-hotfix-1
- 主要資源使用 ?v=5.6.1
- Service Worker 啟用後會清掉舊 cache
