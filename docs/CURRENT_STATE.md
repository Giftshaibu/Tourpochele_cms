# Tourpochele Operations Desk handoff

Repository Giftshaibu/Tourpochele_cms on main. Next.js, Supabase, Nodemailer and Vercel are the selected stack. The single release covers clients, travel bookings, follow-ups and communications. The public site is independent. Follow the latest owner directions, then this handoff, CMS_DESIGN.md and CMS_LAYOUT_COMPONENTS.md.

Implemented a local synthetic demo and server-backed mode. Supabase project tourpochele-cms in eu-west-1 is provisioned. The desk schema, scheduler prerequisites and defaults are applied. Verified 12 RLS-enabled tables, no direct browser access, eight rules and eight templates. One verified staff account has an active Admin profile. The separate configured administrator still needs a verified Auth account. No demo client records, active cron jobs or live sender were added. The offline demo is built with npm run demo after the production build.

Verified locally with strict TypeScript, nine passing tests including PGlite migration and simulated dispatch, Next production build, Chromium demo workflow, reduced motion, keyboard search and 390, 768 and 1440 px layouts. No real messages sent. Full accessibility, hosted auth, live Cron, actual SMS and WhatsApp device handoffs, signed delivery callbacks and backup restoration still need staging verification.

Before launch disable public signup in Supabase Auth, verify the configured admin account and configure server secrets on the project serving the custom domain. Follow README.md without reapplying migrations to the provisioned project. Confirm sender, schedules, retention and staff before real use. Keep email paused until approved. Do not import demo records.

The sign-in page and expanded navigation use the full Tour Pochele logo. Compact navigation uses the suitcase mark. The square PNG is the favicon. Verified the build, nine tests and browser checks at 390, 768 and 1440 pixels, including the offline demo.

The test data was cleared by the owner. The existing verified administrator profile was normalized. The canonical business settings row is desk. Multi-channel custom reminders are manual. Rules support multiple channels and opt-in SMTP automation. Nodemailer replaced Resend. Production has SMTP variable names configured. The scheduler and live delivery remain unverified and inactive. No real messages were sent. Strict TypeScript, 11 tests, production build and Chromium demo checks passed.
