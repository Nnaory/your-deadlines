-- Interface language of the user (docs/V1_PLAN.md F2). English is the default.
alter table public.user_settings
  add column language text not null default 'en'
  check (language in ('en', 'id'));

comment on column public.user_settings.language is 'Interface language: en (English, default) or id (Bahasa Indonesia).';