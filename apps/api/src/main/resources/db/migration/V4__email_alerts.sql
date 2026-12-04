-- Alert e-mails carry an unsubscribe link: the token identifies the profile without a login.
alter table profiles
  add column email_alerts boolean not null default true,
  add column unsubscribe_token uuid not null default gen_random_uuid() unique;
