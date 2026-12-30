create table accounts (
  handle text primary key,
  name text not null,
  bio text not null default '',
  accent text not null,
  salt text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table sessions (
  token_hash text primary key,
  handle text not null references accounts(handle) on delete cascade,
  expires_at timestamptz not null
);

create table posts (
  id text primary key,
  author_handle text not null references accounts(handle) on delete cascade,
  body text not null,
  created_at bigint not null,
  expires_at bigint not null,
  ttl text not null,
  group_id text
);

create table likes (
  post_id text not null references posts(id) on delete cascade,
  handle text not null references accounts(handle) on delete cascade,
  primary key (post_id, handle)
);

create table comments (
  id text primary key,
  post_id text not null references posts(id) on delete cascade,
  author_handle text not null references accounts(handle) on delete cascade,
  body text not null,
  created_at bigint not null
);

create table messages (
  id text primary key,
  group_id text not null,
  author_handle text not null references accounts(handle) on delete cascade,
  body text not null,
  created_at bigint not null
);

create table group_members (
  group_id text not null,
  handle text not null references accounts(handle) on delete cascade,
  primary key (group_id, handle)
);

create table follows (
  follower text not null references accounts(handle) on delete cascade,
  following text not null references accounts(handle) on delete cascade,
  primary key (follower, following)
);

create table notices (
  id text primary key,
  to_handle text not null references accounts(handle) on delete cascade,
  from_handle text not null references accounts(handle) on delete cascade,
  kind text not null,
  post_id text,
  created_at bigint not null,
  read boolean not null default false
);

create index posts_expires_at_idx on posts (expires_at);
create index messages_group_created_idx on messages (group_id, created_at);
create index notices_to_handle_idx on notices (to_handle, created_at);
create index sessions_handle_idx on sessions (handle);
