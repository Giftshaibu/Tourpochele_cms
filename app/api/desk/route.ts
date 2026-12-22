import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { transaction, dispatch, event } from "../../../server";
import { change, view, log, check } from "../../../engine";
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
    if (job === "webhook") {
      if (!env.RESEND_WEBHOOK_SECRET) return fail("Disabled", 403);
      const h = (k: string) => req.headers.get("svix-" + k) || "";
      const e = new Resend(env.RESEND_API_KEY).webhooks.verify({
        payload: await req.text(),
        headers: {
          id: h("id"),
          timestamp: h("timestamp"),
          signature: h("signature"),
        },
        webhookSecret: env.RESEND_WEBHOOK_SECRET,
      });
      if ("email_id" in e.data)
        await transaction((s) =>
          event(
            s,
            h("id"),
            String((e.data as { email_id: string }).email_id),
            e.type,
          ),
        );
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
        if (
          !s.profiles.length &&
          user.email_confirmed_at &&
          user.email === env.ADMIN_EMAIL
        )
          s.profiles.push({
            id: user.id,
            name: user.email!.split("@")[0],
            role: "Admin",
            active: "yes",
          });
        const u = s.profiles.find((p) => p.id === user.id);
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
