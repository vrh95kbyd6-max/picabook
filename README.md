# Picabook

短句社交牆 / A short-note wall: posts are capped at 60 characters and can disappear after 1 hour, 1 day, or 7 days. Glass UI, `#` topics, `@` mentions, groups, profiles, and a 中文 / EN switch.

Sign in with Google, Apple, or an email code. Accounts, posts, follows, direct messages, and group chats are stored on the server.

Google needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Apple needs `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, and `APPLE_PRIVATE_KEY`. Email codes are sent when `RESEND_API_KEY` is set.

## 本機執行

```bash
npm install
npm run dev
```

瀏覽器打開 `http://127.0.0.1:5173`。

## 正式建置

```bash
npm run build
npm start
```
