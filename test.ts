import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { sample } from "./demo";
import {
  initial,
  change,
  dt,
  view,
  reconcile,
  live,
  prepare,
  tick,
  render,
  stamp,
} from "./engine";
import { queue, event } from "./server";
function setup() {
  const s = initial();
  s.profiles = sample().profiles;
  change(s, "gift", {
    action: "client",
    name: "Example Client",
    preferred: "Email",
    Email: "yes",
    phone: "0999999999",
    email: "test@example.invalid",
  });
  const input = {
    action: "booking",
    client: s.clients[0].id,
    origin: "Lilongwe",
    destination: "London",
    count: "1",
    reference: "TP101",
    status: "Confirmed",
    departure: "2033-07-20T12:00",
    departureZone: "Europe/London",
  };
  change(s, "gift", input);
  return { s, input };
}
test("contact normalization, duplicate and assignment checks", () => {
  const { s, input } = setup();
  assert.equal(s.clients[0].phone, "+265999999999");
  assert.throws(() =>
    change(s, "gift", {
      action: "client",
      name: "Another",
      phone: "0999999999",
    }),
  );
  assert.equal(view(s, s.profiles[1]).clients.length, 0);
  assert.throws(() => change(s, "maria", input));
  assert.throws(() =>
    change(s, "maria", { action: "rule", id: s.reminder_rules[0].id }),
  );
});
test("schedule once in local flight time and invalidate old times", () => {
  const { s, input } = setup(),
    b = s.bookings[0];
  assert.equal(b.departure, "2033-07-20T11:00:00.000Z");
  reconcile(s, s.profiles[0], b);
  assert.equal(s.reminders.length, 4);
  const r = s.reminders.find((r) => r.name === "Departure reminder")!;
  assert.match(render(s, r), /12:00/);
  change(s, "gift", { ...input, id: b.id, departure: "2033-07-22T12:00" });
  assert(!live(r));
  assert.equal(s.reminders.filter(live).length, 4);
  change(s, "gift", { ...input, id: b.id, status: "Cancelled" });
  assert(!s.reminders.some(live));
  assert.throws(() =>
    change(s, "gift", { ...input, departure: "2033-03-27T01:30" }),
  );
});
test("composer and confirmation are distinct, snooze resumes", () => {
  const s = sample(),
    r = s.reminders[0];
  const act = (next: string) =>
    change(s, "gift", {
      id: r.id,
      status: r.status,
      action: "reminder",
      next,
      hours: "1",
      expectedBody: render(s, r),
      expectedChannel: r.channel,
      expectedRecipient: s.clients[0].phone,
    });
  act("Opened");
  assert.equal(r.status, "Opened");
  act("Snoozed");
  r.due = stamp();
  tick(s);
  assert.equal(r.status, "Due");
  act("Opened");
  act("Sent confirmed");
  assert.equal(r.status, "Completed");
  assert.throws(() => act("Sent confirmed"));
});
test("automation needs approval and consent, webhooks deduplicate", () => {
  const { s } = setup(),
    r = s.reminders.find((r) => r.status === "Due")!;
  queue(s);
  assert.equal(s.email_outbox.length, 0);
  s.business_settings[0].automation = "yes";
  s.reminder_rules.forEach((t) => (t.automatic = "yes"));
  s.clients[0].optout = "yes";
  queue(s);
  assert.equal(s.email_outbox.length, 0);
  assert.throws(() => prepare(s, r));
  s.clients[0].optout = "";
  queue(s);
  queue(s);
  assert.equal(s.email_outbox.length, 1);
  s.email_outbox[0].provider = "mock";
  event(s, "1", "mock", "email.bounced");
  event(s, "1", "mock", "email.bounced");
  event(s, "2", "mock", "email.delivered");
  assert.equal(s.email_events.length, 2);
  assert.equal(r.status, "Failed");
  assert.throws(() => prepare(s, r));
});
test("unknown variables and missing information block sends", () => {
  const { s } = setup(),
    r = s.reminders[0],
    input = { action: "template", id: r.rule };
  assert.throws(() => change(s, "gift", { ...input, body: "{{unknown}}" }));
  change(s, "gift", { ...input, body: "{{airline}}" });
  assert.throws(() => prepare(s, r));
});
test("migration runs in PostgreSQL and protects history and private records", async () => {
  const db = new PGlite();
  try {
    await db.exec(readFileSync("supabase/migrations/001_desk.sql", "utf8"));
    await db.exec(`insert into desk.activity_events values ('1','{"id":"1"}')`);
    await assert.rejects(db.exec("delete from desk.activity_events"));
    await db.exec("create role staff;set role staff");
    await assert.rejects(db.query("select * from desk.clients"));
  } finally {
    await db.close();
  }
});
import { sendOne } from "./server";

test("worker retries explicit temporary SMTP rejection with the same message ID and rechecks consent before submission", async () => {
  const { s } = setup();
  s.business_settings[0].automation = "yes";
  s.reminder_rules.forEach((r) => (r.automatic = "yes"));
  queue(s);
  const keys: string[] = [];
  const mail = {
    async sendMail(body: { html: string; messageId: string }) {
      assert.match(body.html, /Example/);
      keys.push(body.messageId);
      if (keys.length === 1) throw { responseCode: 451 };
      return { accepted: ["test@example.invalid"], messageId: body.messageId };
    },
  };
  const optedOut = structuredClone(s);
  optedOut.clients[0].optout = "yes";
  await sendOne(optedOut, mail, "test@example.invalid");
  assert.equal(keys.length, 0);
  await sendOne(s, mail, "test@example.invalid");
  assert.equal(s.email_outbox[0].status, "Pending");
  s.email_outbox[0].next = stamp();
  await sendOne(s, mail, "test@example.invalid");
  assert.equal(s.email_outbox[0].status, "Accepted");
  assert.equal(await sendOne(s, mail, "test@example.invalid"), false);
  assert.equal(keys.length, 2);
  assert.equal(keys[0], keys[1]);
});
test("a stale preview cannot open a different channel, message or recipient", () => {
  const { s, input } = setup(),
    r = s.reminders.find((r) => r.status === "Due")!,
    c = s.clients[0];
  const launch = {
    action: "reminder",
    id: r.id,
    status: "Due",
    next: "Opened",
    expectedChannel: r.channel,
    expectedRecipient: c.email,
    expectedBody: render(s, r),
  };
  change(s, "gift", { ...input, id: s.bookings[0].id, destination: "Paris" });
  assert.throws(() => change(s, "gift", launch), /changed/);
  launch.expectedBody = render(s, r);
  c.email = "new@example.invalid";
  assert.throws(() => change(s, "gift", launch), /changed/);
  assert.equal(s.message_attempts.length, 0);
  change(s, "gift", { ...launch, expectedRecipient: c.email });
  c.preferred = "SMS";
  change(s, "gift", {
    action: "reminder",
    id: r.id,
    status: "Opened",
    next: "Due",
  });
  assert.equal(r.recipient, undefined);
  assert.equal(r.channel, "SMS");
  assert.equal(s.message_attempts[0].to, c.email);
  assert.match(s.message_attempts[0].body, /Paris/);
});

import { resolveStaff } from "./engine";
test("verified configured admin can join another admin without overriding existing staff", () => {
  const s = initial();
  const first = { id: "one", name: "First", role: "Admin", active: "yes" };
  s.profiles.push(first);
  const admin = "admin@example.invalid";
  const user = { id: "two", email: admin };
  assert.equal(resolveStaff(s, user, admin), undefined);
  const verified = { ...user, email_confirmed_at: stamp() };
  assert.equal(resolveStaff(s, verified, "other@example.invalid"), undefined);
  assert.equal(resolveStaff(s, verified), undefined);
  const second = resolveStaff(s, verified, admin)!;
  assert.equal(second.role, "Admin");
  assert.equal(s.profiles[0], first);
  second.active = "";
  second.role = "Agent";
  assert.equal(resolveStaff(s, verified, admin)?.active, "");
  assert.equal(second.role, "Agent");
  assert.equal(s.profiles.length, 2);
  assert.equal(s.activity_events.length, 1);
});
test("custom reminders split once per selected channel and reject empty selections", () => {
  const { s } = setup();
  const x = {
    action: "custom",
    client: s.clients[0].id,
    name: "Follow up",
    body: "Hello",
    due: "2032-01-01T12:00",
  };
  for (const channels of ["", "SMS,invalid"])
    assert.throws(() => change(s, "gift", { ...x, channels }));
  change(s, "gift", { ...x, channels: "Email,SMS,WhatsApp,SMS" });
  const rows = s.reminders.filter((r) => r.name === x.name);
  assert.deepEqual(rows.map((r) => r.channel).sort(), [
    "Email",
    "SMS",
    "WhatsApp",
  ]);
  assert.throws(() =>
    prepare(
      s,
      rows.find((r) => r.channel === "SMS")!,
    ),
  );
});
test("rules keep separate tasks, preserve consent and hold uncertain SMTP attempts", async () => {
  const { s } = setup();
  const rule = s.reminder_rules.find((r) => r.event === "Confirmed")!;
  const x = {
    action: "rule",
    id: rule.id,
    hours: "0",
    enabled: "yes",
    automatic: "yes",
    channels: "SMS,Email,WhatsApp",
  };
  change(s, "gift", x);
  change(s, "gift", x);
  tick(s);
  const rows = s.reminders.filter((r) => live(r) && r.rule === rule.id);
  assert.equal(rows.length, 3);
  s.business_settings[0].automation = "yes";
  queue(s);
  assert.equal(s.email_outbox.length, 1);
  const mail = {
    async sendMail() {
      throw Error("socket closed");
    },
  };
  await sendOne(s, mail, "test@example.invalid");
  assert.equal(s.email_outbox[0].status, "Review");
  assert.equal(await sendOne(s, mail, "test@example.invalid"), false);
  assert.ok(rows.every((r) => r.status === "Due"));
});
