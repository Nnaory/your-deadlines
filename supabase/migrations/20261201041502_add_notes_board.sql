-- =============================================================================
-- Time-notes wall (docs/V1_1_PLAN.md section 5, docs/DATABASE.md section 19).
--
-- A note is either ON THE BOARD (drawn at a position, stacked by `board_z`) or in
-- STORAGE (kept, not drawn). Existing notes start in storage.
--   on_board  true = drawn on the board, false = in storage (the manager)
--   board_x/y position of the note's top-left corner, set only while on the board
--   board_z   stacking order (a higher number lies on top)
-- Paper color and tilt are not stored: the app derives them from the note id.
-- The board itself has a fixed size in the app; the database only guards against absurd numbers.
-- =============================================================================

alter table public.notes
  add column on_board boolean not null default false,
  add column board_x  integer,
  add column board_y  integer,
  add column board_z  integer not null default 0;

alter table public.notes
  add constraint notes_board_position_check check (
    (on_board and board_x is not null and board_y is not null
       and board_x between 0 and 10000 and board_y between 0 and 10000)
    or (not on_board and board_x is null and board_y is null)
  ),
  add constraint notes_board_z_check check (board_z between 0 and 100000);

comment on column public.notes.on_board is 'true = drawn on the wall, false = kept in storage.';

-- -----------------------------------------------------------------------------
-- At most 60 notes on the board per user, so drawing stays light.
-- -----------------------------------------------------------------------------
create or replace function private.notes_board_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_count integer;
begin
  select count(*) into v_count
    from public.notes
   where user_id = new.user_id and on_board and id <> new.id;
  if v_count >= 60 then
    raise exception 'The board can hold at most 60 notes' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger notes_board_limit
  before insert or update of on_board on public.notes
  for each row when (new.on_board)
  execute function private.notes_board_limit();

-- -----------------------------------------------------------------------------
-- place_note: put a note on the board at (x, y) and on top of the pile, in one step.
-- Used to move a note, to bring it to the front, and to add it back from storage.
-- SECURITY INVOKER: the caller's RLS applies, so only the caller's own notes are touched.
-- When the pile grows tall, the order is renumbered 1..n (the order itself does not change).
-- -----------------------------------------------------------------------------
create or replace function public.place_note(p_id uuid, p_x integer, p_y integer)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_top integer;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select coalesce(max(board_z), 0) into v_top
    from public.notes
   where on_board and id <> p_id;

  update public.notes
     set on_board = true, board_x = p_x, board_y = p_y, board_z = v_top + 1
   where id = p_id;
  if not found then
    raise exception 'Note not found' using errcode = 'P0002';
  end if;

  if v_top + 1 > 1000 then
    with ranked as (
      select id, row_number() over (order by board_z, created_at) as rn
        from public.notes
       where on_board
    )
    update public.notes n set board_z = ranked.rn
      from ranked
     where n.id = ranked.id;
  end if;
end;
$$;

comment on function public.place_note(uuid, integer, integer) is
  'Puts one of the caller''s notes on the board at (x, y), on top of the pile. Runs with the caller''s RLS.';

revoke all on function public.place_note(uuid, integer, integer) from public, anon;
grant execute on function public.place_note(uuid, integer, integer) to authenticated;
