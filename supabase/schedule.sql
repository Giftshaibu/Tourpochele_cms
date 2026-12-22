-- Enable Cron, pg_net and Vault. Add desk_url and desk_secret in Vault first.
select cron.schedule('tourpochele','*/5 * * * *',$$
select net.http_post(url:=(select decrypted_secret from vault.decrypted_secrets where name='desk_url')||'/api/desk?job=cron',
headers:=jsonb_build_object('Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='desk_secret')),body:='{}'::jsonb,timeout_milliseconds:=55000);
$$);
