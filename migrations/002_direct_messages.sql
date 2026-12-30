create table dm_threads (
  id text primary key,
  handle_a text not null references accounts(handle) on delete cascade,
  handle_b text not null references accounts(handle) on delete cascade,
  created_at bigint not null,
  unique (handle_a, handle_b)
);

create table dm_messages (
  id text primary key,
  thread_id text not null references dm_threads(id) on delete cascade,
  author_handle text not null references accounts(handle) on delete cascade,
  body text not null,
  created_at bigint not null
);

create index dm_threads_handle_a_idx on dm_threads (handle_a);
create index dm_threads_handle_b_idx on dm_threads (handle_b);
create index dm_messages_thread_created_idx on dm_messages (thread_id, created_at);
