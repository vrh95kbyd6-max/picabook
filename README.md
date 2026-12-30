# Picabook

短句社交牆：每則貼文最多 60 字，可選 1 小時、1 日或 7 日後消失。玻璃質感介面，支援 `#` 話題與 `@` 提及，以及群組與個人主頁。

## 本機執行

```bash
npm install
npm run dev
```

瀏覽器打開 `http://127.0.0.1:5173`。

## 正式建置

```bash
npm run build
npm run preview
```

資料存在瀏覽器 `localStorage`，重新整理後仍會保留。這是示範用的樣本資料，不是共用後端。
