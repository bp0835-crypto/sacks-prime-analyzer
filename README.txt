Sacks Prime Analyzer v5.8.1 Host Hotfix

修正 v5.8 啟動即停止的問題。
原因：建立房主功能時誤刪 leaveRoom() 與 sendChat()，
但初始化仍直接引用 sendChat，導致 ReferenceError，generate() 未執行，
因此畫面顯示 點數 0 / FPS -- / 空白畫布。

v5.8.1：
- 恢復 leaveRoom()
- 恢復 sendChat()
- 保留房主 / 編輯者 / 觀看者
- 保留踢人、移交房主、鎖定編輯、清空聊天室
- 專案版本字串統一為 5.8.1
- 全新 cache：sacks-v5-8-1-hotfix-1
