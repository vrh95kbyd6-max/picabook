# Picabook

短句社交牆 / A short-note wall: posts are capped at 60 characters and can disappear after 1 hour, 1 day, or 7 days. Glass UI, `#` topics, `@` mentions, groups, profiles, and a 中文 / EN switch.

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
