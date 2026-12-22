# Tourpochele Operations Desk handoff

Repository Giftshaibu/Tourpochele_cms on main. Next.js, Supabase, Resend and Vercel are the selected stack. The single release covers clients, travel bookings, follow-ups and communications. The public site is independent. Follow the latest owner directions, then this handoff, CMS_DESIGN.md and CMS_LAYOUT_COMPONENTS.md.

Implemented a local synthetic demo and server-backed mode. Supabase project tourpochele-cms in eu-west-1 is provisioned. The desk schema, scheduler prerequisites and defaults are applied. Verified 12 RLS-enabled tables, no direct browser access, eight rules and eight templates. No client records, Auth users, active cron jobs or live sender were added. The offline demo is built with npm run demo after the production build.

Verified locally with strict TypeScript, eight passing tests including PGlite migration and simulated dispatch, Next production build, Chromium demo workflow, reduced motion, keyboard search and 390, 768 and 1440 px layouts. No real messages sent. Full accessibility, hosted auth, live Cron, actual SMS and WhatsApp device handoffs, signed delivery callbacks and backup restoration still need staging verification.

Before launch disable public signup in Supabase Auth, confirm the initial administrator and configure server secrets. Follow README.md without reapplying migrations to the provisioned project. Confirm sender, schedules, retention and staff before real use. Keep email paused until approved. Do not import demo records.
