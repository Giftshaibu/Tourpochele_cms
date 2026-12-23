# Tourpochele Operations Desk

Staff-only Next.js application for travel consultants. Run with Node 24 and npm.

Repository · [Giftshaibu/Tourpochele_cms](https://github.com/Giftshaibu/Tourpochele_cms)

## Try it locally

```sh
npm ci
npm run dev
```

Visit http://localhost:3000. With no database or Supabase configuration outside Vercel, the desk starts in demo mode. The browser stores synthetic records under `tourpochele-demo-1`. Clear that key to start over. Use fictional data only. Opening a composer is simulated and scheduled emails stay offline. The sample calendar is relative to the first visit.

Try Clients → Add client, record consent, open the client and choose Add booking. Choose Confirmed and a departure more than seven days away. Save, then check Reminders and Calendar. Open a due reminder to preview the message, launch the composer, and record whether you sent it. In production, a composer launch records an attempt even if the device cannot open the link. Use Copy message or Not sent in that case.

## Standalone demo

Run `npm run build` followed by `npm run demo`. Open the generated Tourpochele-demo.html in a browser. The file embeds the UI, styles and fonts. Its security policy blocks network requests. The demo never opens external messaging apps. Use only synthetic records. Choose Account → Reset demo data to start over. When the browser disables storage, demo changes are temporary.

## Verify

```sh
npm run typecheck
npm test
npm run build
npm start
```

In another shell run `npm run browser` against a fresh local demo on port 3000. Set CHROME to a Chromium executable if it is outside /usr/bin/chromium. The smoke test writes viewport captures under /tmp. The database tests run in isolated PGlite. No live account is needed. Next uses the TypeScript compiler API to avoid a CLI output parsing failure.

## Prepare private staging and production

1. Use separate Supabase projects and private Vercel configurations. Disable public signups. Set the Supabase Auth site URL to the exact HTTPS origin. Configure invitation and recovery email for staff. Use a verified admin account created in Supabase Auth. Set ADMIN_EMAIL to the exact confirmed email. The first verified login for that email creates an administrator even when other staff exist. Existing profiles retain their current roles and active status. Remove the setting after bootstrap.
2. Apply supabase/migrations/001_desk.sql once as the database owner. Use the server-only TLS Supabase transaction pooler URL for DATABASE_URL with an owner connection. Keep desk outside exposed API schemas. All tables use row security and default deny for browser clients. The server verifies Supabase bearer tokens, checks active profiles and applies role and assignment rules before returning data. Do not expose service credentials in any client bundle.
3. Copy the variable names from .env.example into the environment, keeping DEMO_MODE and EMAIL_LIVE set to no. Never commit secrets. Set the URL and browser publishable/anon key before building. Add the service role key to the server only. On Vercel use the Next.js framework preset and Node 24. Restrict previews and staging, and keep production credentials out of both. Redeploy when changing build-time values.
4. Sign in, invite staff via Settings, assign roles and check access with a second test account. Test browser password reset, assignments, archive, cancellation, opt-outs and actual supported phone handoffs with approved internal recipients only. Agents inherit booking access from the assigned client. Reassign clients before disabling a consultant.
5. Enable Supabase Cron, pg_net and Vault. Set a random server CRON_SECRET and store the same value in Vault as desk_secret. Store the HTTPS origin without a trailing slash as desk_url. Apply supabase/schedule.sql once. Check cron.job_run_details and net._http_response for successful calls every five minutes. Alert on missing successful calls for 15 minutes or repeated 5xx responses.
6. Configure Nodemailer with SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS and EMAIL_FROM. For Gmail use smtp.gmail.com on port 465 with SMTP_SECURE=true and a Google app password. Use production-only secrets. SMTP acceptance does not confirm delivery. Monitor the sending mailbox for bounces. Review uncertain attempts before retrying.
7. Review templates, timings and each rule with staff. Configure eligible email rules individually. Verify opt-ins and the pending queue. Set EMAIL_LIVE=yes only in the approved environment, then enable email in Business settings. Disable that switch immediately to pause new submissions. Already accepted emails cannot be recalled. Review failures in Reminders and Activity. Reconcile uncertain submissions against provider records before creating another reminder.
8. Before onboarding real clients, establish retention and consent policies, verify backup coverage and restore an isolated copy. For rollback, pause automation and Cron, restore the prior Vercel build and retain compatible migrations. Reconcile the outbox with the SMTP provider before restarting any restored database.

## Operating limits

Optimised for a small internal desk. The database adapter loads the desk in a transaction protected by one advisory lock and persists changed records. A dispatch call processes up to five emails, each under the same lock. Provider latency can delay other requests. Review throughput and move to scoped queries and a dedicated queue before expanding volume. Automated attempts older than one hour need manual review. Suppressed addresses require review before reuse. Keep work history private.

The app stores timestamps in UTC, displays work in Africa/Blantyre, and uses the specified flight time zone for passenger messages. The calendar groups work by Blantyre date. Demo data does not migrate to production.
