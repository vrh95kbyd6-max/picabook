import { useEffect, useMemo, useState } from 'react'
import {
  GROUPS,
  MAX_POST_LENGTH,
  ME_HANDLE,
  TTL_OPTIONS,
  USERS,
  groupById,
  userByHandle,
} from './data'
import { RichText } from './richText'
import { extractTags } from './tags'
import { navigate, parseHash } from './route'
import {
  createPost,
  loadJoinedGroupIds,
  loadLivePosts,
  toggleGroup,
} from './store'
import type { Post, Route, TtlId } from './types'

function remainingLabel(expiresAt: number, now: number): string {
  const ms = Math.max(0, expiresAt - now)
  const minutes = Math.ceil(ms / 60000)
  if (minutes < 60) return `${minutes} 分鐘後消失`
  const hours = Math.ceil(minutes / 60)
  if (hours < 24) return `${hours} 小時後消失`
  const days = Math.ceil(hours / 24)
  return `${days} 日後消失`
}

function Avatar({ handle, size = 40 }: { handle: string; size?: number }) {
  const user = userByHandle(handle)
  const label = user?.name.slice(0, 1) ?? '?'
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

function Composer({
  groupId,
  onPosted,
}: {
  groupId: string | null
  onPosted: () => void
}) {
  const [text, setText] = useState('')
  const [ttl, setTtl] = useState<TtlId>('1d')
  const remaining = MAX_POST_LENGTH - text.length
  const canPost = text.trim().length > 0 && text.length <= MAX_POST_LENGTH

  function handleChange(value: string) {
    setText(value.slice(0, MAX_POST_LENGTH))
  }

  function submit() {
    if (!canPost) return
    createPost({ body: text, ttl, groupId })
    setText('')
    onPosted()
  }

  return (
    <section className="glass composer" aria-label="發佈短句">
      <div className="composer-head">
        <Avatar handle={ME_HANDLE} />
        <div>
          <strong>講一句就好</strong>
          <p>最多 {MAX_POST_LENGTH} 字，時間到就消失。</p>
        </div>
      </div>
      <label className="sr-only" htmlFor="composer-input">
        貼文內容
      </label>
      <textarea
        id="composer-input"
        value={text}
        maxLength={MAX_POST_LENGTH}
        rows={3}
        placeholder="例如：今晚月色好靚 #夜記 @mina"
        onChange={(event) => handleChange(event.target.value)}
      />
      <div className="composer-meta">
        <div className="ttl-row" role="radiogroup" aria-label="消失時間">
          {TTL_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={ttl === option.id}
              className={ttl === option.id ? 'chip chip-on' : 'chip'}
              onClick={() => setTtl(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <span className={remaining <= 10 ? 'counter counter-warn' : 'counter'}>
          {text.length}/{MAX_POST_LENGTH}
        </span>
      </div>
      <button type="button" className="primary" disabled={!canPost} onClick={submit}>
        發佈
      </button>
    </section>
  )
}

function PostCard({
  post,
  now,
  onOpenProfile,
  showGroupPill = true,
}: {
  post: Post
  now: number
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
          <Avatar handle={post.authorHandle} />
          <span>
            <strong>{author?.name ?? post.authorHandle}</strong>
            <small>@{post.authorHandle}</small>
          </span>
        </button>
        <span className="expiry">{remainingLabel(post.expiresAt, now)}</span>
      </header>
      <RichText
        text={post.body}
        onTag={(tag) => navigate({ name: 'tag', tag })}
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
          {group.name}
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

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  const [posts, setPosts] = useState<Post[]>(() => loadLivePosts())
  const [joined, setJoined] = useState<string[]>(() => loadJoinedGroupIds())
  const [now, setNow] = useState(() => Date.now())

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

  function refresh() {
    const stamp = Date.now()
    setNow(stamp)
    setPosts(loadLivePosts(stamp))
    setJoined(loadJoinedGroupIds())
  }

  const homePosts = posts
  const group =
    route.name === 'group' ? groupById(route.id) : undefined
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
          extractTags(post.body).some(
            (tag) => tag.toLowerCase() === route.tag.toLowerCase(),
          ),
        )
      : []

  const trending = useMemo(() => {
    const counts = new Map<string, number>()
    for (const post of posts) {
      for (const tag of extractTags(post.body)) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1)
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [posts])

  const navItems: { label: string; route: Route; active: boolean }[] = [
    { label: '首頁', route: { name: 'home' }, active: route.name === 'home' },
    {
      label: '群組',
      route: { name: 'groups' },
      active: route.name === 'groups' || route.name === 'group',
    },
    {
      label: '我',
      route: { name: 'me' },
      active: route.name === 'me' || (route.name === 'profile' && route.handle === ME_HANDLE),
    },
  ]

  return (
    <div className="page">
      <div className="aurora" aria-hidden="true" />
      <div className="app-shell">
        <aside className="sidebar glass">
          <a className="brand" href="#/" onClick={() => navigate({ name: 'home' })}>
            <span className="brand-mark">P</span>
            <span>
              <strong>Picabook</strong>
              <small>短句，過期就散</small>
            </span>
          </a>
          <nav className="side-nav">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                className={item.active ? 'nav-btn nav-on' : 'nav-btn'}
                onClick={() => navigate(item.route)}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="side-note">
            <p>樣本資料只存在呢部瀏覽器。</p>
          </div>
        </aside>

        <main className="main">
          <header className="topbar glass">
            <a className="brand brand-compact" href="#/">
              <span className="brand-mark">P</span>
              <strong>Picabook</strong>
            </a>
            <span className="topbar-copy">
              {route.name === 'home' && '今晚牆'}
              {route.name === 'groups' && '群組'}
              {route.name === 'group' && (group?.name ?? '群組')}
              {(route.name === 'me' || route.name === 'profile') && '個人主頁'}
              {route.name === 'tag' && `#${route.tag}`}
            </span>
          </header>

          {route.name === 'home' ? (
            <div className="layout-home">
              <div className="feed">
                <Composer groupId={null} onPosted={refresh} />
                {homePosts.length === 0 ? (
                  <EmptyState title="牆暫時係空嘅" body="寫低第一句，等佢慢慢消失。" />
                ) : (
                  homePosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      now={now}
                      onOpenProfile={(handle) =>
                        navigate(
                          handle === ME_HANDLE
                            ? { name: 'me' }
                            : { name: 'profile', handle },
                        )
                      }
                    />
                  ))
                )}
              </div>
              <aside className="rail">
                <section className="glass rail-card">
                  <h2>熱門話題</h2>
                  {trending.length === 0 ? (
                    <p>暫時未有話題。</p>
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
                  <h2>而家喺度</h2>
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
                          <Avatar handle={user.handle} size={32} />
                          <span>
                            <strong>{user.name}</strong>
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
                      <h2>{item.name}</h2>
                      <p>{item.blurb}</p>
                      <small>{item.memberHandles.length} 位成員</small>
                    </div>
                    <div className="group-actions">
                      <button
                        type="button"
                        className="ghost"
                        onClick={() => navigate({ name: 'group', id: item.id })}
                      >
                        進入
                      </button>
                      <button
                        type="button"
                        className={isJoined ? 'chip chip-on' : 'chip'}
                        onClick={() => setJoined(toggleGroup(item.id))}
                      >
                        {isJoined ? '已加入' : '加入'}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : null}

          {route.name === 'group' ? (
            group ? (
              <div className="stack">
                <section className="glass hero-card">
                  <p className="eyebrow">群組</p>
                  <h1>{group.name}</h1>
                  <p>{group.blurb}</p>
                  <div className="member-row">
                    {group.memberHandles.map((handle) => (
                      <button
                        key={handle}
                        type="button"
                        className="identity"
                        onClick={() =>
                          navigate(
                            handle === ME_HANDLE
                              ? { name: 'me' }
                              : { name: 'profile', handle },
                          )
                        }
                      >
                        <Avatar handle={handle} size={32} />
                        <span>{userByHandle(handle)?.name}</span>
                      </button>
                    ))}
                  </div>
                </section>
                <Composer groupId={group.id} onPosted={refresh} />
                {posts.filter((post) => post.groupId === group.id).length === 0 ? (
                  <EmptyState title="呢個群組仲未有短句" body="成為第一個開口嘅人。" />
                ) : (
                  posts
                    .filter((post) => post.groupId === group.id)
                    .map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        now={now}
                        showGroupPill={false}
                        onOpenProfile={(handle) =>
                          navigate(
                            handle === ME_HANDLE
                              ? { name: 'me' }
                              : { name: 'profile', handle },
                          )
                        }
                      />
                    ))
                )}
              </div>
            ) : (
              <EmptyState title="搵唔到呢個群組" body="返回群組列表再試。" />
            )
          ) : null}

          {route.name === 'me' || route.name === 'profile' ? (
            profileUser ? (
              <div className="stack">
                <section className="glass hero-card profile-hero">
                  <Avatar handle={profileUser.handle} size={72} />
                  <div>
                    <p className="eyebrow">@{profileUser.handle}</p>
                    <h1>{profileUser.name}</h1>
                    <p>{profileUser.bio}</p>
                    <small>{profilePosts.length} 則仍在牆上</small>
                  </div>
                </section>
                {profileHandle === ME_HANDLE ? (
                  <Composer groupId={null} onPosted={refresh} />
                ) : null}
                {profilePosts.length === 0 ? (
                  <EmptyState title="未有仍然生效嘅短句" body="過期嘅內容已經離開呢頁。" />
                ) : (
                  profilePosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      now={now}
                      onOpenProfile={(handle) =>
                        navigate(
                          handle === ME_HANDLE
                            ? { name: 'me' }
                            : { name: 'profile', handle },
                        )
                      }
                    />
                  ))
                )}
              </div>
            ) : (
              <EmptyState title="搵唔到呢個人" body="可能用戶名寫錯咗。" />
            )
          ) : null}

          {route.name === 'tag' ? (
            <div className="stack">
              <section className="glass hero-card">
                <p className="eyebrow">話題</p>
                <h1>#{route.tag}</h1>
                <p>{tagPosts.length} 則仍然生效嘅短句</p>
              </section>
              {tagPosts.length === 0 ? (
                <EmptyState title="呢個話題暫時冇內容" body="試吓其他 # 標籤。" />
              ) : (
                tagPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    now={now}
                    onOpenProfile={(handle) =>
                      navigate(
                        handle === ME_HANDLE
                          ? { name: 'me' }
                          : { name: 'profile', handle },
                      )
                    }
                  />
                ))
              )}
            </div>
          ) : null}
        </main>
      </div>

      <nav className="bottom-nav glass" aria-label="主要導覽">
        {navItems.map((item) => (
          <button
            key={item.label}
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
