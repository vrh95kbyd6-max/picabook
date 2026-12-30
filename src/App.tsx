import { useEffect, useMemo, useState } from 'react'
import {
  GROUPS,
  MAX_POST_LENGTH,
  ME_HANDLE,
  TTL_OPTIONS,
  USERS,
  displayBio,
  displayGroupBlurb,
  displayGroupName,
  displayName,
  displayPostBody,
  groupById,
  userByHandle,
} from './data'
import { copy, loadLang, remainingLabel, saveLang, type Lang } from './i18n'
import { RichText } from './richText'
import { displayTag, extractTags, tagsMatch } from './tags'
import { navigate, parseHash } from './route'
import {
  createPost,
  loadJoinedGroupIds,
  loadLivePosts,
  toggleGroup,
} from './store'
import type { Group, Post, Route, TtlId, User } from './types'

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
  const remaining = MAX_POST_LENGTH - draft.length
  const canPost = draft.trim().length > 0 && draft.length <= MAX_POST_LENGTH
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
    createPost({ body: draft, ttl, groupId })
    setDraft('')
    onPosted()
  }

  return (
    <section className="glass composer" aria-label={text.composerAria}>
      <div className="composer-head">
        <Avatar user={userByHandle(ME_HANDLE)} lang={lang} />
        <div>
          <strong>{text.composerTitle}</strong>
          <p>{text.composerHint}</p>
        </div>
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
  onOpenProfile,
  showGroupPill = true,
}: {
  post: Post
  now: number
  lang: Lang
  onOpenProfile: (handle: string) => void
  showGroupPill?: boolean
}) {
  const author = userByHandle(post.authorHandle)
  const group = post.groupId ? groupById(post.groupId) : undefined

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
      <RichText
        text={displayPostBody(post, lang)}
        onTag={(tag) => navigate({ name: 'tag', tag: displayTag(tag, lang) })}
        onMention={(handle) =>
          navigate(
            handle === ME_HANDLE
              ? { name: 'me' }
              : { name: 'profile', handle },
          )
        }
      />
      {group && showGroupPill ? (
        <button
          type="button"
          className="group-pill"
          onClick={() => navigate({ name: 'group', id: group.id })}
        >
          {displayGroupName(group, lang)}
        </button>
      ) : null}
    </article>
  )
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="glass empty">
      <strong>{title}</strong>
      <p>{body}</p>
    </div>
  )
}

function openProfile(handle: string) {
  navigate(handle === ME_HANDLE ? { name: 'me' } : { name: 'profile', handle })
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  const [posts, setPosts] = useState<Post[]>(() => loadLivePosts())
  const [joined, setJoined] = useState<string[]>(() => loadJoinedGroupIds())
  const [now, setNow] = useState(() => Date.now())
  const [lang, setLang] = useState<Lang>(() => loadLang())
  const text = copy[lang]

  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onHash)
    if (!window.location.hash) window.location.hash = '#/'
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      const stamp = Date.now()
      setNow(stamp)
      setPosts(loadLivePosts(stamp))
    }, 15000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    document.documentElement.lang = text.htmlLang
    document.title = 'Picabook'
    saveLang(lang)
  }, [lang, text.htmlLang])

  function refresh() {
    const stamp = Date.now()
    setNow(stamp)
    setPosts(loadLivePosts(stamp))
    setJoined(loadJoinedGroupIds())
  }

  function changeLang(next: Lang) {
    setLang(next)
  }

  const homePosts = posts
  const group = route.name === 'group' ? groupById(route.id) : undefined
  const profileHandle =
    route.name === 'me'
      ? ME_HANDLE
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

  const navItems: { id: string; label: string; route: Route; active: boolean }[] = [
    { id: 'home', label: text.home, route: { name: 'home' }, active: route.name === 'home' },
    {
      id: 'groups',
      label: text.groups,
      route: { name: 'groups' },
      active: route.name === 'groups' || route.name === 'group',
    },
    {
      id: 'me',
      label: text.me,
      route: { name: 'me' },
      active: route.name === 'me' || (route.name === 'profile' && route.handle === ME_HANDLE),
    },
  ]

  function topbarTitle() {
    if (route.name === 'home') return text.tonightWall
    if (route.name === 'groups') return text.groups
    if (route.name === 'group') return group ? displayGroupName(group, lang) : text.groups
    if (route.name === 'me' || route.name === 'profile') return text.profile
    if (route.name === 'tag') return `#${displayTag(route.tag, lang)}`
    return 'Picabook'
  }

  return (
    <div className="page">
      <div className="aurora" aria-hidden="true" />
      <div className="app-shell">
        <aside className="sidebar glass">
          <a className="brand" href="#/" onClick={() => navigate({ name: 'home' })}>
            <span className="brand-mark">P</span>
            <span>
              <strong>Picabook</strong>
              <small>{text.tagline}</small>
            </span>
          </a>
          <nav className="side-nav">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={item.active ? 'nav-btn nav-on' : 'nav-btn'}
                onClick={() => navigate(item.route)}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <LangSwitch lang={lang} onChange={changeLang} />
          <div className="side-note">
            <p>{text.sampleNote}</p>
          </div>
        </aside>

        <main className="main">
          <header className="topbar glass">
            <a className="brand brand-compact" href="#/">
              <span className="brand-mark">P</span>
              <strong>Picabook</strong>
            </a>
            <div className="topbar-actions">
              <span className="topbar-copy">{topbarTitle()}</span>
              <LangSwitch lang={lang} onChange={changeLang} />
            </div>
          </header>

          {route.name === 'home' ? (
            <div className="layout-home">
              <div className="feed">
                <Composer groupId={null} lang={lang} onPosted={refresh} />
                {homePosts.length === 0 ? (
                  <EmptyState title={text.emptyWallTitle} body={text.emptyWallBody} />
                ) : (
                  homePosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      now={now}
                      lang={lang}
                      onOpenProfile={openProfile}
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
                    {USERS.filter((user) => user.handle !== ME_HANDLE).map((user) => (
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

          {route.name === 'groups' ? (
            <div className="stack">
              {GROUPS.map((item) => {
                const isJoined = joined.includes(item.id)
                return (
                  <article key={item.id} className="glass group-card">
                    <div>
                      <h2>{displayGroupName(item, lang)}</h2>
                      <p>{displayGroupBlurb(item, lang)}</p>
                      <small>{text.members(item.memberHandles.length)}</small>
                    </div>
                    <div className="group-actions">
                      <button
                        type="button"
                        className="ghost"
                        onClick={() => navigate({ name: 'group', id: item.id })}
                      >
                        {text.enter}
                      </button>
                      <button
                        type="button"
                        className={isJoined ? 'chip chip-on' : 'chip'}
                        onClick={() => setJoined(toggleGroup(item.id))}
                      >
                        {isJoined ? text.joined : text.join}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : null}

          {route.name === 'group' ? (
            group ? (
              <GroupPage
                group={group}
                posts={posts}
                now={now}
                lang={lang}
                onPosted={refresh}
              />
            ) : (
              <EmptyState title={text.missingGroupTitle} body={text.missingGroupBody} />
            )
          ) : null}

          {route.name === 'me' || route.name === 'profile' ? (
            profileUser ? (
              <div className="stack">
                <section className="glass hero-card profile-hero">
                  <Avatar user={profileUser} lang={lang} size={72} />
                  <div>
                    <p className="eyebrow">@{profileUser.handle}</p>
                    <h1>{displayName(profileUser, lang)}</h1>
                    <p>{displayBio(profileUser, lang)}</p>
                    <small>{text.postsLeft(profilePosts.length)}</small>
                  </div>
                </section>
                {profileHandle === ME_HANDLE ? (
                  <Composer groupId={null} lang={lang} onPosted={refresh} />
                ) : null}
                {profilePosts.length === 0 ? (
                  <EmptyState title={text.emptyProfileTitle} body={text.emptyProfileBody} />
                ) : (
                  profilePosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      now={now}
                      lang={lang}
                      onOpenProfile={openProfile}
                    />
                  ))
                )}
              </div>
            ) : (
              <EmptyState title={text.missingUserTitle} body={text.missingUserBody} />
            )
          ) : null}

          {route.name === 'tag' ? (
            <div className="stack">
              <section className="glass hero-card">
                <p className="eyebrow">{text.tagEyebrow}</p>
                <h1>#{displayTag(route.tag, lang)}</h1>
                <p>{text.tagCount(tagPosts.length)}</p>
              </section>
              {tagPosts.length === 0 ? (
                <EmptyState title={text.emptyTagTitle} body={text.emptyTagBody} />
              ) : (
                tagPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    now={now}
                    lang={lang}
                    onOpenProfile={openProfile}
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
            onClick={() => navigate(item.route)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  )
}

function GroupPage({
  group,
  posts,
  now,
  lang,
  onPosted,
}: {
  group: Group
  posts: Post[]
  now: number
  lang: Lang
  onPosted: () => void
}) {
  const text = copy[lang]
  const groupPosts = posts.filter((post) => post.groupId === group.id)

  return (
    <div className="stack">
      <section className="glass hero-card">
        <p className="eyebrow">{text.groupEyebrow}</p>
        <h1>{displayGroupName(group, lang)}</h1>
        <p>{displayGroupBlurb(group, lang)}</p>
        <div className="member-row">
          {group.memberHandles.map((handle) => {
            const user = userByHandle(handle)
            return (
              <button
                key={handle}
                type="button"
                className="identity"
                onClick={() => openProfile(handle)}
              >
                <Avatar user={user} lang={lang} size={32} />
                <span>{user ? displayName(user, lang) : handle}</span>
              </button>
            )
          })}
        </div>
      </section>
      <Composer groupId={group.id} lang={lang} onPosted={onPosted} />
      {groupPosts.length === 0 ? (
        <EmptyState title={text.emptyGroupTitle} body={text.emptyGroupBody} />
      ) : (
        groupPosts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            now={now}
            lang={lang}
            showGroupPill={false}
            onOpenProfile={openProfile}
          />
        ))
      )}
    </div>
  )
}
