import { createClient } from "@supabase/supabase-js";

import { transaction, dispatch } from "../../../server";
import { change, view, log, check, resolveStaff } from "../../../engine";
export const maxDuration = 60;
export async function POST(req: Request) {
  const env = process.env,
    auth = req.headers.get("authorization"),
    job = new URL(req.url).searchParams.get("job");
  const fail = (error: string, status = 400) =>
    Response.json({ error }, { status });
  if (!env.DATABASE_URL) return fail("Database offline", 503);
  try {
    if (job === "cron") {
      if (!env.CRON_SECRET || auth !== "Bearer " + env.CRON_SECRET)
        return fail("Forbidden", 403);
      await transaction(() => true);
      await dispatch();
      return Response.json({ ok: true });
    }
    if (!auth) return fail("Sign in required", 401);
    const sb = createClient(
      env.NEXT_PUBLIC_SUPABASE_URL!,
      env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } },
    );
    const {
      data: { user },
    } = await sb.auth.getUser(auth.slice(7));
    if (!user) return fail("Session expired", 401);
    const x = await req.json();
    return Response.json(
      await transaction(async (s) => {
        const u = resolveStaff(s, user, env.ADMIN_EMAIL);
        if (!u?.active)
          return { error: "Contact your administrator for access" };
        if (x.action === "invite") {
          check(u.role === "Admin" && x.name && x.email, "Admin only");
          const { data, error } = await sb.auth.admin.inviteUserByEmail(
            x.email,
          );
          check(!error && data.user, "Invitation failed");
          const p = {
            id: data.user.id,
            name: x.name,
            role: "Agent",
            active: "yes",
          };
          s.profiles.push(p);
          log(s, u, "Invited " + p.name, p);
        } else if (x.action) {
          try {
            change(s, user.id, x);
          } catch (err) {
            throw new RangeError(
              err instanceof Error ? err.message : "Invalid input",
            );
          }
        }
        return { s: view(s, u), user: user.id };
      }),
    );
  } catch (err) {
    return err instanceof RangeError
      ? fail(err.message)
      : fail("Operation failed. Check access and service configuration.", 500);
  }
}
