alter table accounts add column if not exists avatar bytea;
alter table accounts add column if not exists avatar_type text;

alter table posts add column if not exists photo bytea;
alter table posts add column if not exists photo_type text;

create table if not exists notes (
  handle text primary key references accounts(handle) on delete cascade,
  body text not null,
  created_at bigint not null,
  expires_at bigint not null
);
