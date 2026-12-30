alter table accounts add column if not exists email text;
alter table accounts add column if not exists google_sub text;
alter table accounts add column if not exists apple_sub text;

create unique index if not exists accounts_email_uidx on accounts (email);
create unique index if not exists accounts_google_sub_uidx on accounts (google_sub);
create unique index if not exists accounts_apple_sub_uidx on accounts (apple_sub);

create table if not exists email_codes (
  email text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0
);

delete from accounts;
