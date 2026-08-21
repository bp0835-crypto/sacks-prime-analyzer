Sacks Prime Analyzer v6.0 — Viewer Lock

重大更新：
- 觀看者只能使用「協作」頁
- 繪圖 / 曲線分析 / 多公式比較 / 專案 全部灰色且不可點
- 降為觀看者時會立刻自動切回協作頁
- 升為編輯者後其他頁籤立即恢復，不需重新整理
- 房主不受限制

保留：
房主 / 編輯者 / 觀看者、踢人、移交房主、鎖定編輯、清空聊天室、即時群聊、重疊分析、.spa、CSV、PNG、PWA

Cache:
sacks-v6-viewerlock-1


v6.0.1 Cache Fix
- 新 Service Worker 會立即 skipWaiting + clients.claim
- 啟用時刪除所有舊 cache
- HTML / JS / CSS 改為 network-first
- 資源 URL 升為 ?v=6.0.1
- Cache: sacks-v6-viewerlock-2-1787313009
