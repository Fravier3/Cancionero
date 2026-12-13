-- Public notifications carry only the kind of change and, for liturgy, its date.
-- The app reads the current record through the existing REST permissions.
create or replace function cancionero_private.notify_realtime()
returns trigger language plpgsql security invoker set search_path = ''
as $$
declare
  payload jsonb := jsonb_build_object('scope', TG_ARGV[0]);
begin
  if TG_LEVEL = 'ROW' then
    payload := payload || jsonb_build_object('date',
      case when TG_OP = 'DELETE' then OLD.date else NEW.date end);
  end if;
  perform realtime.send(payload, 'changed', 'cancionero:content:v1', false);
  return null;
exception when others then
  -- REST synchronization remains available if Realtime is temporarily unavailable.
  raise warning 'Cancionero realtime notification failed (%)', SQLSTATE;
  return null;
end;
$$;

revoke all on function cancionero_private.notify_realtime() from public, anon, authenticated;

create trigger cancionero_mass_realtime
after insert or update or delete on public.cancionero_masses
for each row execute function cancionero_private.notify_realtime('mass');

create trigger cancionero_psalm_realtime
after insert or update or delete on public.cancionero_psalm_responses
for each row execute function cancionero_private.notify_realtime('psalm');

create trigger cancionero_song_realtime
after insert or update or delete on public.cancionero_songs
for each statement execute function cancionero_private.notify_realtime('library');

create trigger cancionero_category_realtime
after insert or update or delete on public.cancionero_categories
for each statement execute function cancionero_private.notify_realtime('library');
