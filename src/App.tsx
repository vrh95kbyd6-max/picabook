'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  GROUPS,
  MAX_CHAT_LENGTH,
  MAX_POST_LENGTH,
  TTL_OPTIONS,
  displayBio,
  displayChatBody,
  displayGroupBlurb,
  displayGroupName,
  displayName,
  displayPostBody,
  groupById,
  listKnownUsers,
  userByHandle,
} from './data'
import {
  currentHandle,
  getSessionHandle,
  deleteAccount,
  loadProviders,
  loginWithPassword,
  logoutAccount,
  registerWithPassword,
  resetPassword,
  restoreSession,
  startEmailSignIn,
  startPasswordReset,
  updateProfile,
  verifyEmailSignIn,
} from './auth'
import { copy, loadLang, remainingLabel, saveLang, type Lang } from './i18n'
import { applyTheme, loadTheme, type Theme } from './theme'
import { RichText } from './richText'
import { displayTag, extractTags, tagsMatch } from './tags'
import { navigate, parseHash } from './route'
import {
  addComment,
  clearNote,
  createPost,
  deletePost,
  loadSnapshot,
  markNoticesRead,
  saveNote,
  sendChatMessage,
  sendDm,
  startDm,
  uploadAvatar,
  toggleFollow,
  toggleGroup,
  toggleLike,
} from './store'
import type { ChatMessage, Comment, DmMessage, DmThread, Group, Note, Notice, Post, Route, TtlId, User } from './types'

function NavIcon({ id }: { id: string }) {
  if (id === 'home') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 3.2 3.8 10.1a1 1 0 0 0-.3.74V20a1 1 0 0 0 1 1h5.2v-6.1h4.6V21H19.5a1 1 0 0 0 1-1v-9.16a1 1 0 0 0-.3-.74L12 3.2Z"
        />
      </svg>
    )
  }
  if (id === 'search') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M10.5 4a6.5 6.5 0 1 0 4.03 11.6l4.43 4.44 1.42-1.42-4.44-4.43A6.5 6.5 0 0 0 10.5 4Zm0 2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Z"
        />
      </svg>
    )
  }
  if (id === 'alerts') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 3.2A5.3 5.3 0 0 0 6.7 8.5v2.1L5 13.4V15h14v-1.6l-1.7-2.8V8.5A5.3 5.3 0 0 0 12 3.2Zm-2.2 13.3a2.2 2.2 0 0 0 4.4 0h-4.4Z"
        />
      </svg>
    )
  }
  if (id === 'messages') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M5 4.5h14A1.5 1.5 0 0 1 20.5 6v8A1.5 1.5 0 0 1 19 15.5H9.2L5 19v-3.5H5A1.5 1.5 0 0 1 3.5 14V6A1.5 1.5 0 0 1 5 4.5Z"
        />
      </svg>
    )
  }
  if (id === 'groups') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M8.2 11.2a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2Zm7.6.4a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4ZM3.4 18.6c0-2.5 2.2-4.4 4.8-4.4s4.8 1.9 4.8 4.4V20H3.4v-1.4Zm10.4.2c0-1.5.6-2.8 1.6-3.8 2.3.2 4.2 1.9 4.2 4.1V20h-5.8v-1.2Z"
        />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 12.2a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Zm0 1.8c-3.5 0-6.4 2.1-6.4 4.7V20h12.8v-1.3c0-2.6-2.9-4.7-6.4-4.7Z"
      />
    </svg>
  )
}

function Avatar({
  user,
  lang,
  size = 40,
}: {
  user?: User
  lang: Lang
  size?: number
}) {
  const label = user ? displayName(user, lang).slice(0, 1) : '?'
  if (user?.avatarUrl) {
    return (
      <img
        className="avatar avatar-photo"
        src={user.avatarUrl}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        background: user?.accent ?? '#8892a8',
        fontSize: size * 0.42,
      }}
      aria-hidden="true"
    >
      {label}
    </span>
  )
}

function ThemeSwitch({
  theme,
  lang,
  onChange,
}: {
  theme: Theme
  lang: Lang
  onChange: (theme: Theme) => void
}) {
  const text = copy[lang]
  return (
    <div className="lang-switch" role="group" aria-label={text.themeAria}>
      <button
        type="button"
        className={theme === 'light' ? 'chip chip-on' : 'chip'}
        onClick={() => onChange('light')}
      >
        {text.whiteMode}
      </button>
      <button
        type="button"
        className={theme === 'dark' ? 'chip chip-on' : 'chip'}
        onClick={() => onChange('dark')}
      >
        {text.darkMode}
      </button>
    </div>
  )
}

function LangSwitch({
  lang,
  onChange,
}: {
  lang: Lang
  onChange: (lang: Lang) => void
}) {
  const text = copy[lang]
  return (
    <div className="lang-switch" role="group" aria-label={text.langAria}>
      <button
        type="button"
        className={lang === 'zh' ? 'chip chip-on' : 'chip'}
        onClick={() => onChange('zh')}
      >
        中文
      </button>
      <button
        type="button"
        className={lang === 'en' ? 'chip chip-on' : 'chip'}
        onClick={() => onChange('en')}
      >
        EN
      </button>
    </div>
  )
}

function Composer({
  groupId,
  lang,
  onPosted,
}: {
  groupId: string | null
  lang: Lang
  onPosted: () => void
}) {
  const text = copy[lang]
  const [draft, setDraft] = useState('')
  const [ttl, setTtl] = useState<TtlId>('1d')
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const remaining = MAX_POST_LENGTH - draft.length
  const canPost = (draft.trim().length > 0 || Boolean(photo)) && draft.length <= MAX_POST_LENGTH
  const ttlLabel: Record<TtlId, string> = {
    '1h': text.ttl1h,
    '1d': text.ttl1d,
    '7d': text.ttl7d,
  }

  function handleChange(value: string) {
    setDraft(value.slice(0, MAX_POST_LENGTH))
  }

  function submit() {
    if (!canPost) return
    void createPost({ body: draft, ttl, groupId, photo }).then(() => {
      setDraft('')
      setPhoto(null)
      setPreview('')
      onPosted()
    })
  }

  return (
    <section className="glass composer" aria-label={text.composerAria}>
      <div className="composer-head">
        <Avatar user={userByHandle(currentHandle())} lang={lang} />
      </div>
      <label className="sr-only" htmlFor="composer-input">
        {text.composerLabel}
      </label>
      <textarea
        id="composer-input"
        value={draft}
        maxLength={MAX_POST_LENGTH}
        rows={3}
        placeholder={text.composerPlaceholder}
        onChange={(event) => handleChange(event.target.value)}
      />
      <label className="photo-pick">
        {text.addPhoto}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null
            setPhoto(file)
            setPreview(file ? URL.createObjectURL(file) : '')
          }}
        />
      </label>
      {photo ? <small className="photo-name">{photo.name}</small> : null}
      {preview ? <img className="composer-preview" src={preview} alt="" /> : null}
      <div className="composer-meta">
        <div className="ttl-row" role="radiogroup" aria-label={text.ttlAria}>
          {TTL_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={ttl === option.id}
              className={ttl === option.id ? 'chip chip-on' : 'chip'}
              onClick={() => setTtl(option.id)}
            >
              {ttlLabel[option.id]}
            </button>
          ))}
        </div>
        <div className="counter-wrap">
          <span className="meter-track" aria-hidden="true">
            <span
              className="meter"
              style={{ width: `${(draft.length / MAX_POST_LENGTH) * 100}%` }}
            />
          </span>
          <span className={remaining <= 10 ? 'counter counter-warn' : 'counter'}>
            {draft.length}/{MAX_POST_LENGTH}
          </span>
        </div>
      </div>
      <button type="button" className="primary" disabled={!canPost} onClick={submit}>
        {text.publish}
      </button>
    </section>
  )
}

function postTags(post: Post): string[] {
  return [...extractTags(post.body), ...extractTags(post.bodyEn ?? '')]
}

function PostCard({
  post,
  now,
  lang,
  comments,
  onOpenProfile,
  onChanged,
  showGroupPill = true,
}: {
  post: Post
  now: number
  lang: Lang
  comments: Comment[]
  onOpenProfile: (handle: string) => void
  onChanged: () => void
  showGroupPill?: boolean
}) {
  const text = copy[lang]
  const author = userByHandle(post.authorHandle)
  const group = post.groupId ? groupById(post.groupId) : undefined
  const likedBy = post.likedBy ?? []
  const liked = likedBy.includes(currentHandle())
  const postComments = comments.filter((comment) => comment.postId === post.id)
  const [commentDraft, setCommentDraft] = useState('')
  const [showComments, setShowComments] = useState(false)

  return (
    <article className="glass post-card">
      <header className="post-head">
        <button
          type="button"
          className="identity"
          onClick={() => onOpenProfile(post.authorHandle)}
        >
          <Avatar user={author} lang={lang} />
          <span>
            <strong>{author ? displayName(author, lang) : post.authorHandle}</strong>
            <small>@{post.authorHandle}</small>
          </span>
        </button>
        <span className="expiry">{remainingLabel(post.expiresAt, now, lang)}</span>
      </header>
      {post.photoUrl ? <img className="post-photo" src={post.photoUrl} alt="" /> : null}
      {displayPostBody(post, lang) ? (
      <RichText
        text={displayPostBody(post, lang)}
        onTag={(tag) => navigate({ name: 'tag', tag: displayTag(tag, lang) })}
        onMention={(handle) =>
          navigate(
            handle === currentHandle()
              ? { name: 'me' }
              : { name: 'profile', handle },
          )
        }
      />
      ) : null}
      {group && showGroupPill ? (
        <button
          type="button"
          className="group-pill"
          onClick={() => navigate({ name: 'group', id: group.id })}
        >
          {displayGroupName(group, lang)}
        </button>
      ) : null}
      <div className="post-actions">
        <button
          type="button"
          className={liked ? 'chip chip-on' : 'chip'}
          onClick={() => {
            void toggleLike(post.id).then(onChanged)
          }}
        >
          {liked ? text.liked : text.like} · {likedBy.length}
        </button>
        <button type="button" className="chip" onClick={() => setShowComments((value) => !value)}>
          {text.comment} · {postComments.length}
        </button>
        {post.authorHandle === currentHandle() ? (
          <button
            type="button"
            className="chip"
            onClick={() => {
              void deletePost(post.id).then(onChanged)
            }}
          >
            {text.deletePost}
          </button>
        ) : null}
      </div>
      {showComments ? (
        <div className="comment-box">
          {postComments.map((comment) => {
            const commenter = userByHandle(comment.authorHandle)
            return (
              <p key={comment.id}>
                <button type="button" className="text-link" onClick={() => onOpenProfile(comment.authorHandle)}>
                  {commenter ? displayName(commenter, lang) : comment.authorHandle}
                </button>{' '}
                {comment.body}
              </p>
            )
          })}
          <form
            className="comment-form"
            onSubmit={(event) => {
              event.preventDefault()
              void addComment(post.id, commentDraft).then(() => {
                setCommentDraft('')
                onChanged()
              })
            }}
          >
            <input
              value={commentDraft}
              maxLength={120}
              placeholder={text.commentPlaceholder}
              onChange={(event) => setCommentDraft(event.target.value)}
            />
            <button type="submit" className="chip" disabled={!commentDraft.trim()}>
              {text.send}
            </button>
          </form>
        </div>
      ) : null}
    </article>
  )
}

function ProfileEditor({ lang, onSaved }: { lang: Lang; onSaved: () => void }) {
  const text = copy[lang]
  const user = userByHandle(currentHandle())
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(user?.name ?? '')
  const [handle, setHandle] = useState(user?.handle ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [error, setError] = useState('')

  if (!open) {
    return (
      <button type="button" className="ghost" onClick={() => setOpen(true)}>
        {text.editProfile}
      </button>
    )
  }

  return (
    <form
      className="glass profile-editor"
      onSubmit={(event) => {
        event.preventDefault()
        setError('')
        void updateProfile({ name, bio, handle })
          .then((user) => {
            if (!user) return
            setOpen(false)
            onSaved()
          })
          .catch((caught) => {
            const code = caught instanceof Error ? caught.message : 'invalid'
            setError(code === 'handle' ? text.handleError : code === 'taken' ? text.handleTaken : text.nameError)
          })
      }}
    >
      <div className="profile-photo-edit">
        <Avatar user={user} lang={lang} size={72} />
        <label className="photo-pick">
          {text.addProfilePhoto}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (!file) return
              void uploadAvatar(file).then(onSaved)
            }}
          />
        </label>
      </div>
      <label>
        {text.usernameLabel}
        <input
          value={handle}
          autoCapitalize="none"
          autoCorrect="off"
          onChange={(event) => setHandle(event.target.value)}
        />
      </label>
      <label>
        {text.nameLabel}
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <label>
        {text.bioLabel}
        <input value={bio} onChange={(event) => setBio(event.target.value)} />
      </label>
      {error ? <p className="auth-error">{error}</p> : null}
      <button type="submit" className="primary">
        {text.saveProfile}
      </button>
    </form>
  )
}

function NoteBubble({ note }: { note?: Note }) {
  if (!note) return null
  return <span className="note-bubble">{note.body}</span>
}

function NoteEditor({
  note,
  lang,
  onSaved,
}: {
  note?: Note
  lang: Lang
  onSaved: () => void
}) {
  const text = copy[lang]
  const [draft, setDraft] = useState(note?.body ?? '')
  return (
    <form
      className="glass note-editor"
      onSubmit={(event) => {
        event.preventDefault()
        if (!draft.trim()) return
        void saveNote(draft).then(() => onSaved())
      }}
    >
      <label>
        {text.noteLabel}
        <input
          value={draft}
          maxLength={MAX_POST_LENGTH}
          placeholder={text.notePlaceholder}
          onChange={(event) => setDraft(event.target.value.slice(0, MAX_POST_LENGTH))}
        />
      </label>
      <div className="note-actions">
        <button type="submit" className="primary" disabled={!draft.trim()}>
          {text.shareNote}
        </button>
        {note ? (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              void clearNote().then(() => {
                setDraft('')
                onSaved()
              })
            }}
          >
            {text.clearNote}
          </button>
        ) : null}
      </div>
    </form>
  )
}

function EmptyState({ title }: { title: string }) {
  return (
    <div className="glass empty">
      <strong>{title}</strong>
    </div>
  )
}

function openProfile(handle: string) {
  navigate(handle === currentHandle() ? { name: 'me' } : { name: 'profile', handle })
}

function AuthScreen({
  lang,
  theme,
  onLang,
  onTheme,
  onAuthed,
}: {
  lang: Lang
  theme: Theme
  onLang: (lang: Lang) => void
  onTheme: (theme: Theme) => void
  onAuthed: () => void
}) {
  const text = copy[lang]
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'code'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [remember, setRemember] = useState(true)
  const [previewCode, setPreviewCode] = useState('')
  const [providers, setProviders] = useState({ google: false, apple: false })
  const [error, setError] = useState(() =>
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('auth') === 'failed'
      ? 'failed'
      : '',
  )
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void loadProviders()
      .then((next) => setProviders({ google: next.google, apple: next.apple }))
      .catch(() => undefined)
  }, [])

  async function sendCode() {
    setBusy(true)
    setError('')
    try {
      const result = mode === 'forgot' ? await startPasswordReset(email) : await startEmailSignIn(email)
      setSent(true)
      setPreviewCode(result.previewCode ?? '')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'login')
    } finally {
      setBusy(false)
    }
  }

  async function submitPassword() {
    setBusy(true)
    setError('')
    try {
      if (mode === 'register') await registerWithPassword(email, password, remember)
      else if (mode === 'forgot') await resetPassword(email, code, password)
      else await loginWithPassword(email, password, remember)
      onAuthed()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'login')
    } finally {
      setBusy(false)
    }
  }

  async function confirmCode() {
    setBusy(true)
    setError('')
    try {
      await verifyEmailSignIn(email, code, remember)
      onAuthed()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'code')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page auth-page">
      <div className="aurora" aria-hidden="true" />
      <section className="glass auth-card">
        <img className="brand-mark" src="/icon.png" alt="" />
        <h1>Picabook</h1>
        <LangSwitch lang={lang} onChange={onLang} />
        <ThemeSwitch theme={theme} lang={lang} onChange={onTheme} />
        <button
          type="button"
          className="ghost auth-provider"
          disabled={!providers.google}
          onClick={() => {
            window.location.href = '/api/auth/google'
          }}
        >
          {providers.google ? text.googleSignIn : text.googleUnavailable}
        </button>
        <button
          type="button"
          className="ghost auth-provider"
          disabled={!providers.apple}
          onClick={() => {
            window.location.href = '/api/auth/apple'
          }}
        >
          {providers.apple ? text.appleSignIn : text.appleUnavailable}
        </button>
        <label>
          {text.emailLabel}
          <input
            value={email}
            type="email"
            autoCapitalize="none"
            autoCorrect="off"
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        {mode === 'login' || mode === 'register' || (mode === 'forgot' && sent) ? (
          <label>
            {mode === 'forgot' ? text.newPassword : text.passwordLabel}
            <input
              type="password"
              value={password}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
        ) : null}
        {(mode === 'code' || mode === 'forgot') && sent ? (
          <label>
            {text.emailCodeLabel}
            <input
              value={code}
              inputMode="numeric"
              autoComplete="one-time-code"
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </label>
        ) : null}
        {mode !== 'forgot' ? (
          <label className="auth-remember">
            <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
            {text.staySignedIn}
          </label>
        ) : null}
        {previewCode ? <p className="auth-note">{text.localCode(previewCode)}</p> : null}
        {error ? (
          <p className="auth-error">
            {error === 'email'
              ? text.emailError
              : error === 'code'
                ? text.codeError
                : error === 'password'
                  ? text.passwordError
                  : error === 'taken'
                    ? text.takenError
                    : text.loginError}
          </p>
        ) : null}
        {mode === 'code' || mode === 'forgot' ? (
          sent && mode === 'code' ? (
            <button type="button" className="primary" disabled={busy || code.length !== 6} onClick={() => void confirmCode()}>
              {text.verifyCode}
            </button>
          ) : sent && mode === 'forgot' ? (
            <button
              type="button"
              className="primary"
              disabled={busy || code.length !== 6 || password.length < 6}
              onClick={() => void submitPassword()}
            >
              {text.resetPassword}
            </button>
          ) : (
            <button type="button" className="primary" disabled={busy} onClick={() => void sendCode()}>
              {text.sendCode}
            </button>
          )
        ) : (
          <button type="button" className="primary" disabled={busy} onClick={() => void submitPassword()}>
            {mode === 'register' ? text.createAccount : text.login}
          </button>
        )}
        <div className="auth-links">
          <button type="button" className="text-link" onClick={() => { setMode('login'); setSent(false); setError('') }}>
            {text.login}
          </button>
          <button type="button" className="text-link" onClick={() => { setMode('register'); setSent(false); setError('') }}>
            {text.createAccount}
          </button>
          <button type="button" className="text-link" onClick={() => { setMode('forgot'); setSent(false); setError('') }}>
            {text.forgotPassword}
          </button>
          <button type="button" className="text-link" onClick={() => { setMode('code'); setSent(false); setError('') }}>
            {text.useCode}
          </button>
        </div>
      </section>
    </div>
  )
}

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'home' })
  const [posts, setPosts] = useState<Post[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [threads, setThreads] = useState<DmThread[]>([])
  const [dmMessages, setDmMessages] = useState<DmMessage[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [joined, setJoined] = useState<string[]>([])
  const [comments, setComments] = useState<Comment[]>([])
  const [follows, setFollows] = useState<{ follower: string; following: string }[]>([])
  const [notices, setNotices] = useState<Notice[]>([])
  const [members, setMembers] = useState<{ group_id: string; handle: string }[]>([])
  const [feedMode, setFeedMode] = useState<'all' | 'following'>('all')
  const [query, setQuery] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [lang, setLang] = useState<Lang>('zh')
  const [theme, setTheme] = useState<Theme>('light')
  const [session, setSession] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const text = copy[lang]

  useEffect(() => {
    const storedLang = loadLang()
    const storedTheme = loadTheme()
    setLang(storedLang)
    setTheme(storedTheme)
    applyTheme(storedTheme)
    setRoute(parseHash(window.location.hash))
    const onHash = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onHash)
    if (!window.location.hash) window.location.hash = '#/'
    void restoreSession()
      .then(async (handle) => {
        setSession(handle)
        if (handle) await refresh()
      })
      .finally(() => setReady(true))
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!session) return
    const timer = window.setInterval(() => {
      void refresh()
    }, 2000)
    return () => window.clearInterval(timer)
  }, [session])

  useEffect(() => {
    document.documentElement.lang = text.htmlLang
    document.title = 'Picabook'
  }, [lang, text.htmlLang])

  async function refresh() {
    const stamp = Date.now()
    setNow(stamp)
    const snapshot = await loadSnapshot()
    setPosts(snapshot.posts)
    setMessages(snapshot.messages)
    setThreads(snapshot.threads ?? [])
    setDmMessages(snapshot.dmMessages ?? [])
    setNotes(snapshot.notes ?? [])
    setJoined(snapshot.joinedGroupIds)
    setComments(snapshot.comments)
    setFollows(snapshot.follows)
    setNotices(snapshot.notices)
    setMembers(snapshot.members)
  }

  function changeLang(next: Lang) {
    setLang(next)
    saveLang(next)
  }

  function changeTheme(next: Theme) {
    setTheme(next)
    applyTheme(next)
  }


  const followingHandles = follows
    .filter((edge) => edge.follower === currentHandle())
    .map((edge) => edge.following)
  const homePosts =
    feedMode === 'following'
      ? posts.filter(
          (post) =>
            post.authorHandle === currentHandle() || followingHandles.includes(post.authorHandle),
        )
      : posts
  const groupBase = route.name === 'group' ? groupById(route.id) : undefined
  const group = groupBase
    ? {
        ...groupBase,
        memberHandles: members.filter((member) => member.group_id === groupBase.id).map((member) => member.handle),
      }
    : undefined
  const profileHandle =
    route.name === 'me'
      ? currentHandle()
      : route.name === 'profile'
        ? route.handle
        : null
  const profileUser = profileHandle ? userByHandle(profileHandle) : undefined
  const profilePosts = profileHandle
    ? posts.filter((post) => post.authorHandle === profileHandle)
    : []
  const tagPosts =
    route.name === 'tag'
      ? posts.filter((post) =>
          postTags(post).some((tag) => tagsMatch(tag, route.tag)),
        )
      : []

  const trending = useMemo(() => {
    const counts = new Map<string, number>()
    for (const post of posts) {
      for (const tag of new Set(postTags(post).map((item) => displayTag(item, lang)))) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1)
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [posts, lang])

  const unread = notices.filter((notice) => !notice.read).length
  const navItems: { id: string; label: string; route: Route; active: boolean }[] = [
    { id: 'home', label: text.home, route: { name: 'home' }, active: route.name === 'home' },
    {
      id: 'search',
      label: text.search,
      route: { name: 'search' },
      active: route.name === 'search',
    },
    {
      id: 'groups',
      label: text.groups,
      route: { name: 'groups' },
      active: route.name === 'groups' || route.name === 'group',
    },
    {
      id: 'messages',
      label: text.messages,
      route: { name: 'messages' },
      active: route.name === 'messages' || route.name === 'dm',
    },
    {
      id: 'alerts',
      label: unread ? `${text.alerts} ${unread}` : text.alerts,
      route: { name: 'alerts' },
      active: route.name === 'alerts',
    },
    {
      id: 'me',
      label: text.me,
      route: { name: 'me' },
      active: route.name === 'me' || (route.name === 'profile' && route.handle === currentHandle()),
    },
  ]

  const people = listKnownUsers()
  const searchText = query.trim().toLowerCase()
  const matchedPeople = searchText
    ? people.filter(
        (user) =>
          user.handle.includes(searchText) ||
          user.name.toLowerCase().includes(searchText) ||
          user.nameEn.toLowerCase().includes(searchText),
      )
    : []
  const matchedPosts = searchText
    ? posts.filter((post) => displayPostBody(post, lang).toLowerCase().includes(searchText))
    : []

  if (!ready) return null

  if (!session) {
    return (
      <AuthScreen
        lang={lang}
        theme={theme}
        onLang={changeLang}
        onTheme={changeTheme}
        onAuthed={() => {
          setSession(getSessionHandle())
          void refresh()
        }}
      />
    )
  }

  return (
    <div className={route.name === 'group' || route.name === 'dm' ? 'page page-chat' : 'page'}>
      <div className="aurora" aria-hidden="true" />
      <div className="app-shell">
        <aside className="sidebar glass">
          <a className="brand" href="#/" onClick={() => navigate({ name: 'home' })}>
            <img className="brand-mark" src="/icon.png" alt="" />
            <span>
              <strong>Picabook</strong>
            </span>
          </a>
          <nav className="side-nav">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={item.active ? 'nav-btn nav-on' : 'nav-btn'}
                onClick={() => {
                  if (item.route.name === 'alerts') {
                    void markNoticesRead().then(() => refresh())
                  }
                  navigate(item.route)
                }}
              >
                <NavIcon id={item.id} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <main className="main">
          {route.name === 'home' ? (
            <div className="layout-home">
              <div className="feed">
                <Composer groupId={null} lang={lang} onPosted={refresh} />
                <div className="feed-tabs">
                  <button
                    type="button"
                    className={feedMode === 'all' ? 'chip chip-on' : 'chip'}
                    onClick={() => setFeedMode('all')}
                  >
                    {text.forYou}
                  </button>
                  <button
                    type="button"
                    className={feedMode === 'following' ? 'chip chip-on' : 'chip'}
                    onClick={() => setFeedMode('following')}
                  >
                    {text.followingFeed}
                  </button>
                </div>
                {homePosts.length === 0 ? (
                  <EmptyState title={text.emptyWallTitle} />
                ) : (
                  homePosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      now={now}
                      lang={lang}
                      comments={comments}
                      onOpenProfile={openProfile}
                      onChanged={refresh}
                    />
                  ))
                )}
              </div>
              <aside className="rail">
                <section className="glass rail-card">
                  <h2>{text.trending}</h2>
                  {trending.length === 0 ? (
                    <p>{text.noTags}</p>
                  ) : (
                    <ul className="trend-list">
                      {trending.map(([tag, count]) => (
                        <li key={tag}>
                          <button
                            type="button"
                            onClick={() => navigate({ name: 'tag', tag })}
                          >
                            #{tag}
                          </button>
                          <span>{count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section className="glass rail-card">
                  <h2>{text.people}</h2>
                  <ul className="people-list">
                    {listKnownUsers()
                      .filter((user) => user.handle !== currentHandle())
                      .map((user) => (
                      <li key={user.handle}>
                        <button
                          type="button"
                          className="identity"
                          onClick={() =>
                            navigate({ name: 'profile', handle: user.handle })
                          }
                        >
                          <Avatar user={user} lang={lang} size={32} />
                          <span>
                            <strong>{displayName(user, lang)}</strong>
                            <small>@{user.handle}</small>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              </aside>
            </div>
          ) : null}

          {route.name === 'search' ? (
            <div className="stack">
              <label className="glass search-box">
                <span className="sr-only">{text.search}</span>
                <input
                  value={query}
                  placeholder={text.searchPlaceholder}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              {searchText && matchedPeople.length === 0 && matchedPosts.length === 0 ? (
                <EmptyState title={text.noResults} />
              ) : null}
              {matchedPeople.map((user) => (
                <button
                  key={user.handle}
                  type="button"
                  className="glass group-card identity"
                  onClick={() => openProfile(user.handle)}
                >
                  <Avatar user={user} lang={lang} />
                  <span>
                    <strong>{displayName(user, lang)}</strong>
                    <small>@{user.handle}</small>
                  </span>
                </button>
              ))}
              {matchedPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  now={now}
                  lang={lang}
                  comments={comments}
                  onOpenProfile={openProfile}
                  onChanged={refresh}
                />
              ))}
            </div>
          ) : null}

          {route.name === 'alerts' ? (
            <div className="stack">
              {notices.length === 0 ? (
                <EmptyState title={text.noAlerts} />
              ) : (
                notices.map((notice) => {
                  const from = userByHandle(notice.fromHandle)
                  const label =
                    notice.kind === 'like'
                      ? text.likedNotice
                      : notice.kind === 'comment'
                        ? text.commentNotice
                        : notice.kind === 'follow'
                          ? text.followNotice
                          : notice.kind === 'message'
                            ? text.messageNotice
                            : text.mentionNotice
                  return (
                    <button
                      key={notice.id}
                      type="button"
                      className="glass group-card identity"
                      onClick={() => {
                        void markNoticesRead().then(() => refresh())
                        if (notice.kind === 'message') navigate({ name: 'dm', handle: notice.fromHandle })
                        else openProfile(notice.fromHandle)
                      }}
                    >
                      <Avatar user={from} lang={lang} />
                      <span>
                        <strong>{from ? displayName(from, lang) : notice.fromHandle}</strong>
                        <small>{label}</small>
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          ) : null}

          {route.name === 'groups' ? (
            <div className="stack">
              {GROUPS.map((item) => {
                const isJoined = joined.includes(item.id)
                const last = [...messages]
                  .reverse()
                  .find((message) => message.groupId === item.id)
                const lastAuthor = last ? userByHandle(last.authorHandle) : undefined
                return (
                  <article key={item.id} className="glass group-card chat-row">
                    <button
                      type="button"
                      className="chat-row-main"
                      onClick={() => navigate({ name: 'group', id: item.id })}
                    >
                      <span className="chat-row-mark">{displayGroupName(item, lang).slice(0, 1)}</span>
                      <span>
                        <strong>{displayGroupName(item, lang)}</strong>
                        <small>
                          {last
                            ? `${lastAuthor ? displayName(lastAuthor, lang) : last.authorHandle}: ${displayChatBody(last, lang)}`
                            : displayGroupBlurb(item, lang)}
                        </small>
                      </span>
                    </button>
                    <button
                      type="button"
                      className={isJoined ? 'chip chip-on' : 'chip'}
                      onClick={() => {
                        void toggleGroup(item.id).then(() => refresh())
                      }}
                    >
                      {isJoined ? text.joined : text.join}
                    </button>
                  </article>
                )
              })}
            </div>
          ) : null}

          {route.name === 'messages' ? (
            <div className="stack">
              <section className="glass notes-tray">
                <h2>{text.notesRow}</h2>
                <div className="notes-row">
                  <button
                    type="button"
                    className="note-person"
                    onClick={() => navigate({ name: 'me' })}
                  >
                    <NoteBubble note={notes.find((note) => note.handle === currentHandle())} />
                    <Avatar user={userByHandle(currentHandle())} lang={lang} size={52} />
                    <small>{text.yourNote}</small>
                  </button>
                  {notes
                    .filter((note) => note.handle !== currentHandle())
                    .map((note) => {
                      const person = userByHandle(note.handle)
                      return (
                        <button
                          key={note.handle}
                          type="button"
                          className="note-person"
                          onClick={() => {
                            void startDm(note.handle).then(() => {
                              void refresh()
                              navigate({ name: 'dm', handle: note.handle })
                            })
                          }}
                        >
                          <NoteBubble note={note} />
                          <Avatar user={person} lang={lang} size={52} />
                          <small>{person ? displayName(person, lang) : note.handle}</small>
                        </button>
                      )
                    })}
                </div>
              </section>
              {threads.length === 0 ? <EmptyState title={text.emptyMessagesTitle} /> : null}
              <div className="inbox-list">
              {threads
                .map((thread) => {
                  const last = [...dmMessages].reverse().find((message) => message.threadId === thread.id)
                  return { thread, last }
                })
                .sort((a, b) => (b.last?.createdAt ?? b.thread.createdAt) - (a.last?.createdAt ?? a.thread.createdAt))
                .map(({ thread, last }) => {
                  const person = userByHandle(thread.handle)
                  return (
                    <button
                      key={thread.id}
                      type="button"
                      className="inbox-row"
                      onClick={() => navigate({ name: 'dm', handle: thread.handle })}
                    >
                      <Avatar user={person} lang={lang} size={48} />
                      <span>
                        <strong>{person ? displayName(person, lang) : thread.handle}</strong>
                        <small>{last ? last.body : `@${thread.handle}`}</small>
                      </span>
                      {last ? <time>{formatChatTime(last.createdAt, lang)}</time> : null}
                    </button>
                  )
                })}
              </div>
              <section className="glass rail-card">
                <h2>{text.newMessage}</h2>
                <ul className="people-list">
                  {listKnownUsers()
                    .filter((user) => user.handle !== currentHandle())
                    .map((user) => (
                      <li key={user.handle}>
                        <button
                          type="button"
                          className="identity"
                          onClick={() => {
                            void startDm(user.handle).then(() => {
                              void refresh()
                              navigate({ name: 'dm', handle: user.handle })
                            })
                          }}
                        >
                          <Avatar user={user} lang={lang} size={32} />
                          <span>
                            <strong>{displayName(user, lang)}</strong>
                            <small>@{user.handle}</small>
                          </span>
                        </button>
                      </li>
                    ))}
                </ul>
              </section>
            </div>
          ) : null}

          {route.name === 'dm' ? (
            <DmPage
              key={route.handle}
              handle={route.handle}
              thread={threads.find((thread) => thread.handle === route.handle)}
              messages={dmMessages}
              lang={lang}
              onReady={refresh}
            />
          ) : null}

          {route.name === 'group' ? (
            group ? (
              <GroupPage
                key={group.id}
                group={group}
                messages={messages}
                joined={joined.includes(group.id)}
                lang={lang}
                onJoin={() => {
                  void toggleGroup(group.id).then(() => refresh())
                }}
                onSent={refresh}
              />
            ) : (
              <EmptyState title={text.missingGroupTitle} />
            )
          ) : null}

          {route.name === 'me' || route.name === 'profile' ? (
            profileUser ? (
              <div className="stack">
                <section className="glass hero-card profile-hero">
                  <div className="profile-avatar">
                    <NoteBubble note={notes.find((note) => note.handle === profileUser.handle)} />
                    <Avatar user={profileUser} lang={lang} size={72} />
                  </div>
                  <div>
                    <h1>{displayName(profileUser, lang)}</h1>
                    <p>@{profileUser.handle}</p>
                    <p>{displayBio(profileUser, lang)}</p>
                    <small>
                      {text.followers(
                        follows.filter((edge) => edge.following === profileUser.handle).length,
                      )}
                      {' · '}
                      {text.followingCount(
                        follows.filter((edge) => edge.follower === profileUser.handle).length,
                      )}
                    </small>
                  </div>
                </section>
                {profileHandle !== currentHandle() ? (
                  <>
                    <button
                      type="button"
                      className={
                        follows.some(
                          (edge) =>
                            edge.follower === currentHandle() && edge.following === profileUser.handle,
                        )
                          ? 'chip chip-on'
                          : 'primary'
                      }
                      onClick={() => {
                        void toggleFollow(profileUser.handle).then(() => refresh())
                      }}
                    >
                      {follows.some(
                        (edge) =>
                          edge.follower === currentHandle() && edge.following === profileUser.handle,
                      )
                        ? text.following
                        : text.follow}
                    </button>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => {
                        void startDm(profileUser.handle).then(() => {
                          void refresh()
                          navigate({ name: 'dm', handle: profileUser.handle })
                        })
                      }}
                    >
                      {text.message}
                    </button>
                  </>
                ) : (
                  <ProfileEditor lang={lang} onSaved={refresh} />
                )}
                {profileHandle === currentHandle() ? (
                  <>
                    <NoteEditor
                      note={notes.find((note) => note.handle === currentHandle())}
                      lang={lang}
                      onSaved={refresh}
                    />
                    <Composer groupId={null} lang={lang} onPosted={refresh} />
                    <section className="glass settings-card">
                      <h2>{text.settings}</h2>
                      <LangSwitch lang={lang} onChange={changeLang} />
                      <ThemeSwitch theme={theme} lang={lang} onChange={changeTheme} />
                      <button
                        type="button"
                        className="ghost logout-btn"
                        onClick={() => {
                          void logoutAccount().then(() => setSession(null))
                        }}
                      >
                        {text.logout}
                      </button>
                      <button
                        type="button"
                        className="ghost logout-btn delete-account"
                        onClick={() => {
                          if (!window.confirm(text.confirmDelete)) return
                          void deleteAccount().then(() => setSession(null))
                        }}
                      >
                        {text.deleteAccount}
                      </button>
                    </section>
                  </>
                ) : null}
                {profilePosts.length === 0 ? (
                  <EmptyState title={text.emptyProfileTitle} />
                ) : (
                  profilePosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      now={now}
                      lang={lang}
                      comments={comments}
                      onOpenProfile={openProfile}
                      onChanged={refresh}
                    />
                  ))
                )}
              </div>
            ) : (
              <EmptyState title={text.missingUserTitle} />
            )
          ) : null}

          {route.name === 'tag' ? (
            <div className="stack">
              <section className="glass hero-card">
                <h1>#{displayTag(route.tag, lang)}</h1>
              </section>
              {tagPosts.length === 0 ? (
                <EmptyState title={text.emptyTagTitle} />
              ) : (
                tagPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    now={now}
                    lang={lang}
                    comments={comments}
                    onOpenProfile={openProfile}
                    onChanged={refresh}
                  />
                ))
              )}
            </div>
          ) : null}
        </main>
      </div>

      <nav className="bottom-nav glass" aria-label={text.navAria}>
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.active ? 'nav-btn nav-on' : 'nav-btn'}
            aria-label={item.label}
            onClick={() => {
              if (item.route.name === 'alerts') {
                void markNoticesRead().then(() => refresh())
              }
              navigate(item.route)
            }}
          >
            <NavIcon id={item.id} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

function formatChatTime(createdAt: number, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en' : 'zh-HK', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(createdAt)
}

function needsStamp(previous: number | undefined, current: number) {
  return previous == null || current - previous > 5 * 60 * 1000
}

function GroupPage({
  group,
  messages,
  joined,
  lang,
  onJoin,
  onSent,
}: {
  group: Group
  messages: ChatMessage[]
  joined: boolean
  lang: Lang
  onJoin: () => void
  onSent: () => void
}) {
  const text = copy[lang]
  const thread = messages.filter((message) => message.groupId === group.id)
  const [draft, setDraft] = useState('')
  const [followBottom, setFollowBottom] = useState(true)
  const threadRef = useRef<HTMLDivElement>(null)
  const canSend = joined && draft.trim().length > 0 && draft.length <= MAX_CHAT_LENGTH

  function scrollThreadToBottom() {
    const threadEl = threadRef.current
    if (!threadEl) return
    threadEl.scrollTop = threadEl.scrollHeight
  }

  useEffect(() => {
    if (followBottom) scrollThreadToBottom()
  }, [thread.length, followBottom])

  function submit() {
    if (!canSend) return
    void sendChatMessage(group.id, draft).then(() => {
      setDraft('')
      onSent()
    })
  }

  return (
    <div className="chat-shell glass">
      <header className="chat-header">
        <button type="button" className="chat-back" aria-label={text.back} onClick={() => navigate({ name: 'groups' })}>
          ‹
        </button>
        <div className="chat-person">
          <span className="chat-row-mark">{displayGroupName(group, lang).slice(0, 1)}</span>
          <h1>{displayGroupName(group, lang)}</h1>
          <small>
            {text.members(
              group.memberHandles.includes(currentHandle()) || !joined
                ? group.memberHandles.length
                : group.memberHandles.length + 1,
            )}
          </small>
        </div>
        <span />
      </header>
      <div
        className="chat-thread"
        ref={threadRef}
        onScroll={(event) => {
          const threadEl = event.currentTarget
          const distance = threadEl.scrollHeight - threadEl.scrollTop - threadEl.clientHeight
          setFollowBottom(distance < 48)
        }}
      >
        <div className="chat-messages">
          {thread.length === 0 ? (
            <EmptyState title={text.emptyGroupTitle} />
          ) : (
            thread.map((message, index) => {
              const previous = thread[index - 1]
              const next = thread[index + 1]
              const mine = message.authorHandle === currentHandle()
              const author = userByHandle(message.authorHandle)
              const stacked = previous?.authorHandle === message.authorHandle && !needsStamp(previous.createdAt, message.createdAt)
              const tail = !next || next.authorHandle !== message.authorHandle || needsStamp(message.createdAt, next.createdAt)
              const showAvatar = !mine && tail
              return (
                <div key={message.id}>
                  {needsStamp(previous?.createdAt, message.createdAt) ? (
                    <div className="chat-stamp">{formatChatTime(message.createdAt, lang)}</div>
                  ) : null}
                  <div className={`${mine ? 'bubble-row mine' : 'bubble-row'}${stacked ? ' stacked' : ''}`}>
                    {mine ? null : showAvatar ? (
                      <button type="button" className="identity" onClick={() => openProfile(message.authorHandle)}>
                        <Avatar user={author} lang={lang} size={28} />
                      </button>
                    ) : (
                      <span className="bubble-spacer" />
                    )}
                    <div className={`${mine ? 'bubble bubble-mine' : 'bubble'}${tail ? ' tail' : ''}`}>
                      {!mine && !stacked ? (
                        <strong>{author ? displayName(author, lang) : message.authorHandle}</strong>
                      ) : null}
                      <RichText
                        text={displayChatBody(message, lang)}
                        onTag={(tag) => navigate({ name: 'tag', tag })}
                        onMention={(handle) => openProfile(handle)}
                      />
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
      {followBottom ? null : (
        <button
          type="button"
          className="follow-bottom"
          onClick={() => {
            setFollowBottom(true)
            scrollThreadToBottom()
          }}
        >
          {text.latest}
        </button>
      )}
      {joined ? (
        <form
          className="chat-composer"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <label className="sr-only" htmlFor="chat-input">
            {text.chatPlaceholder}
          </label>
          <textarea
            id="chat-input"
            rows={1}
            value={draft}
            maxLength={MAX_CHAT_LENGTH}
            placeholder={text.chatPlaceholder}
            onChange={(event) => setDraft(event.target.value.slice(0, MAX_CHAT_LENGTH))}
            onFocus={() => window.scrollTo(0, 0)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                submit()
              }
            }}
          />
          <button type="submit" className="chat-send" disabled={!canSend} aria-label={text.send}>
            ↑
          </button>
        </form>
      ) : (
        <div className="chat-join">
          <p>{text.joinToChat}</p>
          <button type="button" className="primary chat-join-btn" onClick={onJoin}>
            {text.join}
          </button>
        </div>
      )}
    </div>
  )
}

function DmPage({
  handle,
  thread,
  messages,
  lang,
  onReady,
}: {
  handle: string
  thread?: DmThread
  messages: DmMessage[]
  lang: Lang
  onReady: () => void
}) {
  const text = copy[lang]
  const person = userByHandle(handle)
  const threadMessages = thread ? messages.filter((message) => message.threadId === thread.id) : []
  const [draft, setDraft] = useState('')
  const [followBottom, setFollowBottom] = useState(true)
  const [ready, setReady] = useState(Boolean(thread))
  const threadRef = useRef<HTMLDivElement>(null)
  const canSend = ready && Boolean(thread) && draft.trim().length > 0 && draft.length <= MAX_CHAT_LENGTH

  useEffect(() => {
    let cancelled = false
    void startDm(handle)
      .then(() => {
        if (!cancelled) {
          setReady(true)
          onReady()
        }
      })
      .catch(() => {
        if (!cancelled) setReady(false)
      })
    return () => {
      cancelled = true
    }
  }, [handle])

  function scrollThreadToBottom() {
    const threadEl = threadRef.current
    if (!threadEl) return
    threadEl.scrollTop = threadEl.scrollHeight
  }

  useEffect(() => {
    if (followBottom) scrollThreadToBottom()
  }, [threadMessages.length, followBottom])

  function submit() {
    if (!canSend || !thread) return
    void sendDm(thread.id, draft).then(() => {
      setDraft('')
      onReady()
    })
  }

  if (!person && ready) {
    return <EmptyState title={text.missingChatTitle} />
  }

  return (
    <div className="chat-shell glass">
      <header className="chat-header">
        <button type="button" className="chat-back" aria-label={text.back} onClick={() => navigate({ name: 'messages' })}>
          ‹
        </button>
        <div className="chat-person">
          <Avatar user={person} lang={lang} size={36} />
          <h1>{person ? displayName(person, lang) : handle}</h1>
        </div>
        <span />
      </header>
      <div
        className="chat-thread"
        ref={threadRef}
        onScroll={(event) => {
          const threadEl = event.currentTarget
          const distance = threadEl.scrollHeight - threadEl.scrollTop - threadEl.clientHeight
          setFollowBottom(distance < 48)
        }}
      >
        <div className="chat-messages">
          {threadMessages.length === 0 ? (
            <EmptyState title={text.emptyGroupTitle} />
          ) : (
            threadMessages.map((message, index) => {
              const previous = threadMessages[index - 1]
              const next = threadMessages[index + 1]
              const mine = message.authorHandle === currentHandle()
              const author = userByHandle(message.authorHandle)
              const stacked = previous?.authorHandle === message.authorHandle && !needsStamp(previous.createdAt, message.createdAt)
              const tail = !next || next.authorHandle !== message.authorHandle || needsStamp(message.createdAt, next.createdAt)
              return (
                <div key={message.id}>
                  {needsStamp(previous?.createdAt, message.createdAt) ? (
                    <div className="chat-stamp">{formatChatTime(message.createdAt, lang)}</div>
                  ) : null}
                  <div className={`${mine ? 'bubble-row mine' : 'bubble-row'}${stacked ? ' stacked' : ''}`}>
                    {mine ? null : tail ? (
                      <button type="button" className="identity" onClick={() => openProfile(message.authorHandle)}>
                        <Avatar user={author} lang={lang} size={28} />
                      </button>
                    ) : (
                      <span className="bubble-spacer" />
                    )}
                    <div className={`${mine ? 'bubble bubble-mine' : 'bubble'}${tail ? ' tail' : ''}`}>
                      <RichText
                        text={message.body}
                        onTag={(tag) => navigate({ name: 'tag', tag })}
                        onMention={(mention) => openProfile(mention)}
                      />
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
      {followBottom ? null : (
        <button
          type="button"
          className="follow-bottom"
          onClick={() => {
            setFollowBottom(true)
            scrollThreadToBottom()
          }}
        >
          {text.latest}
        </button>
      )}
      <form
        className="chat-composer"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <label className="sr-only" htmlFor="dm-input">
          {text.chatPlaceholder}
        </label>
        <textarea
          id="dm-input"
          rows={1}
          value={draft}
          maxLength={MAX_CHAT_LENGTH}
          placeholder={text.chatPlaceholder}
          onChange={(event) => setDraft(event.target.value.slice(0, MAX_CHAT_LENGTH))}
          onFocus={() => window.scrollTo(0, 0)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              submit()
            }
          }}
        />
        <button type="submit" className="chat-send" disabled={!canSend} aria-label={text.send}>
          ↑
        </button>
      </form>
    </div>
  )
}
