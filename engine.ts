import { DateTime } from "luxon";
import { z } from "zod";
export const zone = "Africa/Blantyre",
  channels = ["WhatsApp", "SMS", "Email"],
  states = [
    "Enquiry",
    "Confirmed",
    "Ticket issued",
    "Travel completed",
    "Cancelled",
  ];
export const dt = (iso?: string, tz = zone) =>
  iso ? DateTime.fromISO(iso, { zone: tz }) : DateTime.now().setZone(tz);
export const stamp = () => new Date().toISOString();
export type Row = { id: string; [key: string]: string };
export const tables = [
  "profiles",
  "clients",
  "bookings",
  "reminders",
  "reminder_rules",
  "message_templates",
  "activity_events",
  "consent_events",
  "message_attempts",
  "email_outbox",
  "email_events",
  "business_settings",
] as const;
export type Table = (typeof tables)[number];
export type Store = Record<Table, Row[]>;
export const uid = () => crypto.randomUUID();
export const variables =
  "client_first_name booking_reference origin destination departure_date departure_time return_date return_time airline consultant_name business_phone".split(
    " ",
  );
const defaults: [string, string, number, string][] = [
  [
    "Enquiry follow-up",
    "Enquiry",
    24,
    "Just following up on your travel enquiry. How can we help?",
  ],
  [
    "Booking confirmation",
    "Confirmed",
    0,
    "Your booking {{booking_reference}} to {{destination}} is confirmed.",
  ],
  [
    "Ticket issued",
    "Ticket issued",
    0,
    "Your ticket for {{destination}} has been issued. Reference {{booking_reference}}.",
  ],
  [
    "Upcoming trip",
    "departure",
    -168,
    "Your trip to {{destination}} is a week away. Please check your travel documents.",
  ],
  [
    "Travel preparation",
    "departure",
    -48,
    "Please prepare your travel documents for your trip to {{destination}} on {{departure_date}}.",
  ],
  [
    "Departure reminder",
    "departure",
    -24,
    "Your flight from {{origin}} to {{destination}} departs on {{departure_date}} at {{departure_time}}. Safe travels!",
  ],
  [
    "Return flight",
    "return",
    -24,
    "Your return flight from {{destination}} is on {{return_date}} at {{return_time}}.",
  ],
  [
    "Welcome back",
    "Travel completed",
    48,
    "Welcome back! How was your trip to {{destination}}? We would love your feedback.",
  ],
];
export function initial() {
  const s = Object.fromEntries(tables.map((t) => [t, []])) as unknown as Store;
  s.business_settings = [
    { id: "desk", name: "Tourpochele", phone: "", automation: "" },
  ];
  for (const [name, event, hours, msg] of defaults) {
    s.reminder_rules.push({
      id: event + hours,
      name,
      event,
      hours: String(hours),
      enabled: "yes",
    });
    s.message_templates.push({
      id: event + hours,
      name,
      version: "1",
      body: "Hello {{client_first_name}}, " + msg + " — Tourpochele",
    });
  }
  return s;
}
export function check(value: unknown, msg: string): asserts value {
  if (!value) throw Error(msg);
}
export function get(rows: Row[], id: string) {
  const r = rows.find((x) => x.id === id);
  check(r, "Record unavailable");
  return r;
}
export const live = (r: Row) =>
  ["Scheduled", "Due", "Opened", "Snoozed"].includes(r.status);
export function log(s: Store, u: Row, name: string, row: Row) {
  s.activity_events.unshift({
    id: uid(),
    name,
    actor: u.name,
    at: stamp(),
    record: row.id,
    client: row.client || row.id,
    booking: row.booking || row.id,
  });
}
export function view(s: Store, u: Row) {
  const all = u.role !== "Agent",
    clients = s.clients.filter((c) => all || c.owner === u.id),
    allowed = (r: Row) => clients.some((c) => c.id === r.client);
  return {
    ...s,
    clients,
    profiles:
      u.role === "Admin"
        ? s.profiles
        : all
          ? s.profiles.map(({ id, name, role, active }) => ({
              id,
              name,
              role,
              active,
            }))
          : [u],
    bookings: s.bookings.filter(allowed),
    reminders: s.reminders.filter(allowed),
    activity_events: s.activity_events.filter((r) => all || allowed(r)),
    consent_events: [],
    email_events: [],
    email_outbox: [],
    message_attempts: s.message_attempts.filter(allowed),
  };
}
export function eligible(c: Row, ch: string) {
  return !!(
    c[ch] &&
    !c.archived &&
    !c.optout &&
    (ch === "Email" ? c.email : c.phone)
  );
}
export function render(s: Store, r: Row) {
  const c = get(s.clients, r.client),
    b = r.booking ? get(s.bookings, r.booking) : null,
    t = s.message_templates.find((t) => t.id === r.rule);
  const when = (key: string, fmt: string) =>
    b?.[key] ? dt(b[key], b[key + "Zone"]).toFormat(fmt) : "";
  const vals: Record<string, string> = {
    client_first_name: c.name.split(" ")[0],
    consultant_name: get(s.profiles, c.owner).name,
    business_phone: s.business_settings[0].phone,
    departure_date: when("departure", "dd LLL yyyy"),
    departure_time: when("departure", "HH:mm ZZZZ"),
    return_date: when("return", "dd LLL yyyy"),
    return_time: when("return", "HH:mm ZZZZ"),
  };
  for (const key of ["airline", "origin", "destination", "reference"])
    vals[key === "reference" ? "booking_reference" : key] = b?.[key] || "";
  return (r.body || t?.body || "").replace(
    /{{(\w+)}}/g,
    (_, k) => vals[k] || "{{" + k + "}}",
  );
}
export function prepare(s: Store, r: Row) {
  const c = get(s.clients, r.client);
  check(eligible(c, r.channel), "Check consent and contact details");
  const body = render(s, r);
  check(body && !/[{}]/.test(body), "Missing template information");
  return {
    body,
    to: r.channel === "Email" ? c.email : c.phone,
    channel: r.channel,
    version: s.message_templates.find((t) => t.id === r.rule)?.version || "1",
  };
}
function selected(value: string) {
  const list = [...new Set(value.split(",").filter(Boolean))];
  check(
    list.length && list.every((ch) => channels.includes(ch)),
    "Select at least one valid channel",
  );
  return list;
}
export function reconcile(s: Store, u: Row, b: Row) {
  const c = get(s.clients, b.client),
    keep = new Set<string>();
  for (const rule of s.reminder_rules) {
    const flight = ["departure", "return"].includes(rule.event);
    const anchor = flight
      ? ["Confirmed", "Ticket issued"].includes(b.status) && b[rule.event]
      : rule.event === b.status && b.changed;
    if (!anchor || !rule.enabled || c.archived) continue;
    const due = new Date(
      Date.parse(anchor) + Number(rule.hours) * 3600000,
    ).toISOString();
    const base = [b.id, rule.id, anchor, due].join("|");
    for (const channel of rule.channels
      ? selected(rule.channels)
      : [c.preferred]) {
      const existing = s.reminders.find(
        (r) =>
          r.status !== "Superseded" &&
          r.channel === channel &&
          (r.key === base || r.key?.startsWith(base + "|")),
      );
      const key = existing?.key || base + "|" + channel;
      keep.add(key);
      if (
        s.reminders.some((r) => r.key === key && r.status !== "Superseded") ||
        Date.parse(due) < Date.now() - 60000 ||
        (flight && Date.parse(anchor) <= Date.now())
      )
        continue;
      const r = {
        id: uid(),
        key,
        rule: rule.id,
        name: rule.name,
        client: c.id,
        booking: b.id,
        due,
        channel,
        status: "Scheduled",
      };
      s.reminders.push(r);
      log(s, u, "Scheduled " + r.name, r);
    }
  }
  for (const r of s.reminders.filter(
    (r) => r.booking === b.id && live(r) && !keep.has(r.key),
  )) {
    r.status = "Superseded";
    log(s, u, "Cancelled stale " + r.name, r);
  }
}
export const system = { id: "system", name: "Scheduler" };
export function tick(s: Store) {
  for (const r of s.reminders)
    if (
      ["Scheduled", "Snoozed"].includes(r.status) &&
      Date.parse(r.due) <= Date.now()
    ) {
      r.status = "Due";
      log(s, system, r.name + " due", r);
    }
}
const input = z.record(
  z.string().regex(/^[a-zA-Z]+$/),
  z.string().max(3000).trim(),
);
export function change(s: Store, user: string, raw: unknown) {
  const x = input.parse(raw),
    u = get(s.profiles, user);
  check(u.active, "Account disabled");
  const v = view(s, u),
    admin = u.role === "Admin",
    id = x.id || uid();
  const save = (table: Table, row: Row) => {
    const list = s[table],
      i = list.findIndex((a) => a.id === id);
    if (i < 0) list.unshift(row);
    else list[i] = row;
    log(
      s,
      u,
      (i < 0 ? "Added " : "Updated ") + (row.name || row.reference),
      row,
    );
  };
  switch (x.action) {
    case "client": {
      const old = x.id ? get(v.clients, id) : undefined;
      const phone = (x.phone || "")
        .replace(/[ ()-]/g, "")
        .replace(/^0/, "+265");
      check(x.name && (phone || x.email), "Enter name and contact details");
      check(
        !phone || /^\+[1-9]\d{7,14}$/.test(phone),
        "Use international format or a Malawi number",
      );
      check(!x.email || z.email().safeParse(x.email).success, "Invalid email");
      check(
        !s.clients.some(
          (c) =>
            c.id !== id &&
            ((phone && c.phone === phone) ||
              (x.email && x.email.toLowerCase() === c.email.toLowerCase())),
        ),
        "Contact already exists. Search clients or ask your manager.",
      );
      const owner = u.role === "Agent" ? u.id : x.owner || u.id;
      check(
        get(s.profiles, owner).active && channels.includes(x.preferred),
        "Invalid assignment or channel",
      );
      const c: Row = {
        id,
        name: x.name,
        phone,
        email: x.email || "",
        owner,
        preferred: x.preferred,
        notes: x.notes || "",
        archived: x.archived || "",
        optout: x.optout || "",
      };
      for (const k of channels) c[k] = c.optout ? "" : x[k] || "";
      save("clients", c);
      if (!old || [...channels, "optout"].some((k) => old[k] !== c[k])) {
        s.consent_events.push({
          id: uid(),
          at: stamp(),
          actor: user,
          client: id,
          allowed: channels.filter((k) => c[k]).join(","),
          optout: c.optout,
        });
        log(s, u, "Consent recorded for " + c.name, c);
      }
      for (const r of s.reminders.filter((r) => r.client === id && live(r))) {
        if (c.archived) {
          r.status = "Cancelled";
          log(s, u, "Archived reminder", r);
        } else if (
          r.rule &&
          !get(s.reminder_rules, r.rule).channels &&
          old?.preferred !== c.preferred &&
          r.status !== "Opened"
        )
          r.channel = c.preferred;
      }
      break;
    }
    case "booking": {
      const old = x.id ? get(v.bookings, id) : null,
        c = get(v.clients, x.client);
      check(
        !c.archived &&
          (!old || old.client === c.id) &&
          x.reference &&
          x.origin &&
          x.destination &&
          states.includes(x.status),
        "Check client, reference and itinerary",
      );
      check(
        !s.bookings.some((b) => b.id !== id && b.reference === x.reference),
        "Duplicate reference",
      );
      check(
        Number.isInteger(+x.count) && +x.count > 0,
        "Enter traveller count",
      );
      const b: Row = {
        id,
        client: c.id,
        reference: x.reference,
        status: x.status,
        changed: old?.status === x.status ? old.changed : stamp(),
        origin: x.origin,
        destination: x.destination,
        airline: x.airline || "",
        ticket: x.ticket || "",
        count: x.count,
        notes: x.notes || "",
      };
      for (const k of ["departure", "return"]) {
        const tz = x[k + "Zone"] || zone,
          time = dt(x[k], tz);
        check(
          !x[k] ||
            (time.isValid &&
              time.toFormat("yyyy-MM-dd'T'HH:mm") === x[k] &&
              time.getPossibleOffsets().length === 1),
          "Invalid or ambiguous flight time or zone",
        );
        b[k + "Zone"] = tz;
        b[k] = x[k] ? time.toUTC().toISO()! : "";
      }
      check(
        b.status === "Enquiry" || b.status === "Cancelled" || b.departure,
        "Enter departure",
      );
      check(
        !b.return || (b.departure && b.return > b.departure),
        "Return must follow departure",
      );
      save("bookings", b);
      if (old && old.status !== b.status) {
        if (states.indexOf(old.status) >= states.indexOf(b.status)) {
          check(
            u.role !== "Agent" && x.reason,
            "Manager correction reason required",
          );
        }
        log(s, u, old.status + " → " + b.status + " " + (x.reason || ""), b);
      }
      reconcile(s, u, b);
      break;
    }
    case "custom": {
      check(!x.id, "Unexpected id");
      const c = get(v.clients, x.client);
      check(
        !c.archived &&
          x.name &&
          x.body &&
          !/[{}]/.test(x.body) &&
          x.due &&
          dt(x.due).isValid,
        "Check reminder details",
      );
      for (const channel of selected(x.channels ?? x.channel ?? ""))
        save("reminders", {
          id: uid(),
          client: c.id,
          name: x.name,
          body: x.body,
          due: dt(x.due).toUTC().toISO()!,
          channel,
          status: "Scheduled",
        });
      break;
    }
    case "reminder": {
      const r = get(v.reminders, id);
      check(
        live(r) && r.status === x.status,
        "Refresh to see the latest status",
      );
      const to = x.next;
      check(
        to === "Cancelled" ||
          (["Due", "Opened"].includes(r.status) && to === "Snoozed") ||
          (r.status === "Due" && to === "Opened") ||
          (r.status === "Opened" && ["Due", "Sent confirmed"].includes(to)),
        "Invalid reminder transition",
      );
      if (to === "Opened") {
        const data = prepare(s, r);
        check(
          data.body.trim() === x.expectedBody &&
            data.to === x.expectedRecipient &&
            data.channel === x.expectedChannel,
          "Contact or message changed. Close the reminder, refresh and review it again.",
        );
        check(
          data.channel !== "Email" ||
            !s.email_outbox.some((o) => o.reminder === id),
          "Email already queued",
        );
        r.snapshot = data.body;
        r.openedBy = user;
        r.recipient = data.to;
        s.message_attempts.unshift({
          ...data,
          id: uid(),
          client: r.client,
          reminder: id,
          at: stamp(),
          status: to,
        });
      }
      if (r.status === "Opened" && (to === "Due" || to === "Snoozed")) {
        // Preserve the previous attempt in message_attempts and refresh the active preview.
        delete r.snapshot;
        delete r.recipient;
        delete r.openedBy;
        if (r.rule && !get(s.reminder_rules, r.rule).channels)
          r.channel = get(s.clients, r.client).preferred;
      }
      if (to === "Snoozed") {
        check(+x.hours > 0 && +x.hours <= 720, "Choose snooze period");
        r.due = new Date(Date.now() + 3600000 * +x.hours).toISOString();
      }
      r.status = to;
      log(s, u, r.name + " · " + to, r);
      if (to === "Sent confirmed") {
        r.status = "Completed";
        log(s, u, "Completed " + r.name, r);
      }
      break;
    }
    default: {
      check(admin, "Admin only");
      if (x.action === "rule") {
        const rule = get(s.reminder_rules, id);
        check(
          x.hours && Number.isFinite(+x.hours) && Math.abs(+x.hours) <= 8760,
          "Invalid hours",
        );
        Object.assign(rule, {
          hours: x.hours,
          channels:
            x.channels === undefined
              ? rule.channels || ""
              : x.channels
                ? selected(x.channels).join(",")
                : "",
          enabled: x.enabled || "",
          automatic: x.automatic || "",
        });
        log(s, u, "Changed rule " + rule.name, rule);
        for (const b of s.bookings) reconcile(s, u, b);
      } else if (x.action === "template") {
        const t = get(s.message_templates, id);
        check(
          x.body &&
            !/[{}]/.test(
              x.body.replace(/{{(\w+)}}/g, (m, k) =>
                variables.includes(k) ? "" : m,
              ),
            ),
          "Unknown variable",
        );
        t.body = x.body;
        t.version = String(+t.version + 1);
        log(s, u, "Edited " + t.name, t);
      } else if (x.action === "settings") {
        check(x.name, "Enter business name");
        save("business_settings", {
          id: get(s.business_settings, id).id,
          name: x.name,
          phone: x.phone,
          automation: x.automation || "",
        });
      } else if (x.action === "profile") {
        const p = get(s.profiles, id);
        check(
          id !== user && ["Admin", "Manager", "Agent"].includes(x.role),
          "Invalid staff change",
        );
        Object.assign(p, { role: x.role, active: x.active || "" });
        log(s, u, "Changed access for " + p.name, p);
      } else throw Error("Unknown command");
    }
  }
  tick(s);
}

// Only provision a missing profile. An explicit deactivation or role change wins.
export function resolveStaff(
  s: Store,
  user: { id: string; email?: string; email_confirmed_at?: string | null },
  adminEmail?: string,
): Row | undefined {
  const existing = s.profiles.find((p) => p.id === user.id);
  if (existing) return existing;
  if (
    !user.email_confirmed_at ||
    !user.email ||
    !adminEmail ||
    user.email.toLowerCase() !== adminEmail.trim().toLowerCase()
  )
    return;
  const profile = {
    id: user.id,
    name: user.email.split("@")[0],
    role: "Admin",
    active: "yes",
  };
  s.profiles.push(profile);
  log(s, system, "Configured administrator activated", profile);
  return profile;
}
