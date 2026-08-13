Sacks Prime Analyzer v5.6 — ChatFix

主要修正：
- 聊天室改用更穩定的訊息讀取與排序
- 每則訊息同時記錄 server timestamp 與 client timestamp
- 新增聊天室同步狀態顯示
- 送出失敗會顯示錯誤並把訊息放回輸入框
- 顯示最近 200 則訊息，不再只看到第一則
- 修正房間 metadata 與專案版本仍寫 5.4 的問題
- 新增全新 client id key：sacks-v56-client-id

保留：
- v5.5 重疊分析
- 重疊矩陣
- 自動分析
- 多公式比較
- 私人房間
- 群聊
- 在線成員
- .spa / CSV / PNG / PWA

快取：
- 全新 cache：sacks-v5-6-chatfix-1
- 主要資源使用 ?v=5.6
- Service Worker 啟用時清除舊 cache
