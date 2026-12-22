create schema desk;
revoke all on schema desk from public;
do $$
declare t text;
begin
foreach t in array array['profiles','clients','bookings','reminders','reminder_rules','message_templates','activity_events','consent_events','message_attempts','email_outbox','email_events','business_settings'] loop
 execute format('create table desk.%I (id text primary key, data jsonb not null check (data->>''id''=id))',t);
 execute format('alter table desk.%I enable row level security',t);
 execute format('revoke all on desk.%I from public',t);
end loop;
end $$;
create unique index reminder_keys on desk.reminders ((data->>'key')) where data->>'status'<>'Superseded';
create unique index dispatch_once on desk.email_outbox ((data->>'reminder'));
create unique index refs on desk.bookings ((data->>'reference'));
create function desk.immutable() returns trigger language plpgsql as $$begin raise exception 'History is immutable';end$$;
create trigger immutable_events before update or delete on desk.activity_events for each row execute function desk.immutable();
