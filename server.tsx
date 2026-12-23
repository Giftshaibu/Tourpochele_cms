import postgres from "postgres";
import nodemailer from "nodemailer";
import { render as html } from "@react-email/render";
import {
  initial,
  tables,
  Store,
  Row,
  prepare,
  stamp,
  tick,
  log,
  get,
  system,
  uid,
} from "./engine";
let db: ReturnType<typeof postgres>;
export async function transaction<T>(
  fn: (s: Store) => T | Promise<T>,
): Promise<T> {
  db ??= postgres(process.env.DATABASE_URL!, {
    prepare: false,
    max: 2,
    ssl: "require",
  });
  return (await db.begin(async (sql) => {
    await sql`select pg_advisory_xact_lock(625791)`;
    const s = initial(),
      before = new Map<string, string>();
    const rows = await sql.unsafe(
      tables
        .map((t) => "select '" + t + "' as kind,data from desk." + t)
        .join(" union all "),
    );
    for (const t of tables) {
      const list = rows.filter((r) => r.kind === t).map((r) => r.data as Row);
      if (t === "business_settings") {
        const canonical = list.find((r) => r.id === "desk");
        if (canonical) s[t] = [canonical];
      } else if (list.length) s[t] = list;
      for (const r of list) before.set(t + r.id, JSON.stringify(r));
    }
    tick(s);
    const result = await fn(s);
    for (const t of tables)
      for (const r of s[t]) {
        const str = JSON.stringify(r);
        if (before.get(t + r.id) !== str)
          await sql`insert into desk.${sql(t)} (id,data) values (${r.id},${sql.json(r)}) on conflict(id) do update set data=excluded.data`;
      }
    return result;
  })) as T;
}
export function queue(s: Store) {
  const biz = s.business_settings[0];
  if (!biz.automation) return;
  for (const r of s.reminders.filter(
    (r) =>
      r.channel === "Email" &&
      r.status === "Due" &&
      s.reminder_rules.some((t) => t.id === r.rule && t.automatic && t.enabled),
  )) {
    if (s.email_outbox.some((a) => a.reminder === r.id)) continue;
    try {
      const msg = prepare(s, r);
      const o = {
        ...msg,
        id: uid(),
        reminder: r.id,
        client: r.client,
        subject: r.name,
        brand: biz.name,
        status: "Pending",
        attempts: "0",
        at: stamp(),
        next: stamp(),
      };
      s.email_outbox.push(o);
      log(s, system, "Queued " + r.name, r);
    } catch {
      continue;
    }
  }
}
export function event(s: Store, id: string, provider: string, type: string) {
  if (s.email_events.some((e) => e.id === id)) return;
  const o = s.email_outbox.find((o) => o.provider === provider);
  if (!o) throw Error("Unknown submission");
  const r = get(s.reminders, o.reminder);
  s.email_events.push({ id, provider, type, at: stamp() });
  log(s, system, r.name + " · " + type, r);
  if (
    [
      "email.bounced",
      "email.complained",
      "email.failed",
      "email.suppressed",
    ].includes(type)
  ) {
    r.status = "Failed";
    r.delivery = type;
    if (type !== "email.failed") {
      const c = get(s.clients, r.client);
      if (c.email === o.to) c.Email = "";
      s.consent_events.push({
        id: uid(),
        at: stamp(),
        client: c.id,
        actor: "system",
        reason: type,
      });
    }
  } else if (type === "email.delivered" && r.status !== "Failed")
    r.delivery = type;
}
type Sender = {
  sendMail: (message: {
    from: string;
    to: string;
    subject: string;
    text: string;
    html: string;
    messageId: string;
  }) => Promise<{ messageId: string; accepted: unknown[] }>;
};
export async function dispatch() {
  const env = process.env;
  if (env.EMAIL_LIVE !== "yes") return;
  if (!env.SMTP_USER || !env.SMTP_PASS || !env.EMAIL_FROM)
    throw Error("SMTP configuration missing");
  const port = Number(env.SMTP_PORT || 465);
  const secure =
    env.SMTP_SECURE === undefined ? port === 465 : env.SMTP_SECURE === "true";
  const mail = nodemailer.createTransport({
    host: env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure,
    requireTLS: !secure,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  await transaction(queue);
  const start = Date.now();
  for (let i = 0; i < 5 && Date.now() - start < 30000; i++) {
    // Commit the claim before contacting SMTP. A crash needs review, never a blind resend.
    const id = await transaction(claim);
    if (!id) break;
    await transaction((s) => sendOne(s, mail, env.EMAIL_FROM!, id));
  }
}
export function claim(s: Store) {
  if (!s.business_settings[0].automation) return;
  const o = s.email_outbox.find(
    (o) => o.status === "Pending" && o.next <= stamp(),
  );
  if (!o) return;
  o.status = "Review";
  get(s.reminders, o.reminder).delivery = "Check provider";
  return o.id;
}
export async function sendOne(
  s: Store,
  mail: Sender,
  from: string,
  id = claim(s),
) {
  if (!id) return false;
  const o = get(s.email_outbox, id);
  if (o.status !== "Review" || !s.business_settings[0].automation) return false;
  const r = get(s.reminders, o.reminder);
  let ok = false;
  try {
    const m = prepare(s, r);
    ok =
      m.to === o.to &&
      m.body === o.body &&
      r.status === "Due" &&
      r.channel === "Email" &&
      s.reminder_rules.some(
        (t) => t.id === r.rule && t.enabled && t.automatic,
      ) &&
      Date.now() - Date.parse(r.due) < 3600000 &&
      !s.email_outbox.some(
        (a) =>
          a.to === o.to &&
          s.email_events.some(
            (e) =>
              e.provider === a.provider &&
              [
                "email.bounced",
                "email.complained",
                "email.suppressed",
              ].includes(e.type),
          ),
      );
  } catch {}
  if (!ok) {
    o.status = "Review";
    r.delivery = "Review required";
    log(s, system, "Email held for review", r);
    return true;
  }
  o.attempts = String(+o.attempts + 1);
  try {
    const result = await mail.sendMail({
      messageId: "<" + o.id + "@tourpochele.com>",
      from,
      to: o.to,
      subject: o.subject,
      text: o.body,
      html: await html(
        <html>
          <body
            style={{
              fontFamily: "Arial",
              background: "#fff8f2",
              padding: 32,
            }}
          >
            <h2 style={{ borderTop: "4px solid #fe6601", paddingTop: 20 }}>
              {o.brand}
            </h2>
            <p style={{ whiteSpace: "pre-line" }}>{o.body}</p>
          </body>
        </html>,
      ),
    });
    if (!result.accepted.length) throw Error("No acceptance");
    o.provider = result.messageId;
    o.status = "Accepted";
    r.status = "Completed";
    r.delivery = "Accepted";
    r.snapshot = o.body;
    r.recipient = o.to;
  } catch (error) {
    const code = (error as { responseCode?: number })?.responseCode || 0;
    if (code >= 500 && code < 600) {
      o.status = "Rejected";
      r.status = "Failed";
      r.delivery = "Rejected";
    } else if (code >= 400 && code < 500 && +o.attempts < 4) {
      o.status = "Pending";
      r.delivery = "Retry pending";
      o.next = new Date(
        Date.now() + 300000 * 2 ** (+o.attempts - 1),
      ).toISOString();
    } else {
      o.status = "Review";
      r.delivery = "Check provider";
    }
  }
  s.message_attempts.unshift({ ...o, id: uid(), at: stamp() });
  log(s, system, r.name + " · " + o.status, r);
  return true;
}
