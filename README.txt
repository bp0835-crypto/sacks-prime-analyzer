Sacks Prime Analyzer v5.1 Collaborative

新增：
- Firebase Anonymous Authentication
- Firebase Realtime Database
- 6 位協作房間碼
- 建立 / 加入 / 離開房間
- 在線成員顯示
- 公式新增、刪除、啟用狀態即時同步
- 自動分析後選取的曲線可同步到房間
- 協作活動紀錄
- Web / Android PWA / Windows 瀏覽器共用房間

Firebase：
Project: sacks-prime-analyzer
Database region: asia-southeast1

GitHub Pages：
把本資料夾中的網站檔案上傳到原 sacks-prime-analyzer repository 根目錄，
覆蓋舊 v5.0 檔案，Commit 後 GitHub Pages 會自動更新。

重要：
目前 Realtime Database 規則要求 auth != null。
這是基本協作測試規則。正式公開使用時應再升級成房間成員制安全規則。
