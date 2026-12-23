"use client";
import { Button } from "../components/ui/button";
import { useState, useEffect, useRef, ReactNode } from "react";
import { createClient } from "@supabase/supabase-js";
import { Dialog } from "radix-ui";
import {
  LayoutDashboard,
  Users,
  Plane,
  CalendarDays,
  FileText,
  Settings,
  Search,
  Bell,
  Plus,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Clock3,
  MessageCircle,
  MessageSquare,
  Mail,
  History,
  AlarmClock,
  AlarmClockCheck,
  Ellipsis,
  X,
  PanelLeft,
  LogOut,
  PlaneTakeoff,
  Check,
  CalendarClock,
  ChevronDown,
} from "lucide-react";
import {
  Store,
  Row,
  change,
  dt,
  zone,
  states,
  channels,
  get,
  tick,
  eligible,
  render,
  variables,
  live,
} from "../engine";
import { sample } from "../demo";
const pages = [
  "Overview",
  "Clients",
  "Bookings",
  "Reminders",
  "Calendar",
  "Templates",
  "Activity",
  "Settings",
];
const icons = [
  LayoutDashboard,
  Users,
  Plane,
  AlarmClock,
  CalendarDays,
  FileText,
  History,
  Settings,
];
const metrics = [
  "Due today",
  "Overdue",
  "Upcoming departures",
  "Awaiting confirmation",
];
const auth =
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      )
    : null;
const initials = (name: string) =>
  name
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("");
const key = "tourpochele-demo-1";
const dateInput = "yyyy-MM-dd'T'HH:mm";
type Data = Record<string, string>;
function Field({
  label,
  k,
  value = "",
  type = "text",
  options,
  required = false,
}: {
  label: string;
  k: string;
  value?: string;
  type?: string;
  options?: (string | string[])[];
  required?: boolean;
}) {
  return (
    <label className={type}>
      {type !== "checkbox" && label}
      {options ? (
        <select name={k} defaultValue={value || undefined} required={required}>
          {options.map((a) => (
            <option
              key={typeof a === "string" ? a : a[0]}
              value={typeof a === "string" ? a : a[0]}
            >
              {typeof a === "string" ? a : a[1]}
            </option>
          ))}
        </select>
      ) : type === "area" ? (
        <textarea name={k} defaultValue={value} required={required} />
      ) : type === "checkbox" ? (
        <>
          <input
            type="checkbox"
            name={k}
            value="yes"
            defaultChecked={!!value}
          />
          {label}
        </>
      ) : (
        <input type={type} name={k} defaultValue={value} required={required} />
      )}
    </label>
  );
}
function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className={compact ? "wordmark compact" : "wordmark"}>
      <img
        src="/tour-pochele-logo.png"
        alt="Tour Pochele Travel Solutions"
        width={250}
        height={101}
      />
    </span>
  );
}

export default function Desk({ demo }: { demo: boolean }) {
  const [data, set] = useState<Store>(),
    [user, setUser] = useState("gift"),
    [page, P] = useState(0),
    [q, Q] = useState(""),
    [filter, F] = useState("All"),
    [modal, M] = useState(""),
    [id, I] = useState(""),
    [err, E] = useState(""),
    [busy, B] = useState(false),
    [collapsed, C] = useState(false),
    [day, D] = useState(dt()),
    [mode, V] = useState("Month"),
    [ch, H] = useState(""),
    [agent, A] = useState(""),
    [login, L] = useState("Sign in"),
    [updated, U] = useState(""),
    [notice, N] = useState(""),
    [draft, T] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const temporaryDemo = useRef<string | null>(null);
  const [temporary, setTemporary] = useState(false);
  function open(m = "", i = "") {
    M(m);
    I(i);
    E("");
    N("");
    T("");
  }
  function go(p: number, f = "All") {
    if (location.protocol !== "file:")
      history.pushState(
        null,
        "",
        "?view=" + pages[p].toLowerCase() + "&filter=" + encodeURIComponent(f),
      );
    P(p);
    F(f);
    Q("");
    H("");
    A("");
    open();
    window.scrollTo(0, 0);
  }
  async function run(x: Data = {}, after?: (s: Store) => void) {
    B(true);
    E("");
    try {
      let s: Store;
      if (demo) {
        let saved = temporaryDemo.current;
        if (saved === null) {
          try {
            saved = localStorage.getItem(key);
          } catch {
            setTemporary(true);
          }
        }
        s = JSON.parse(saved || "null") || sample();
        if (x.action) change(s, "gift", x);
        tick(s);
        const serialized = JSON.stringify(s);
        try {
          localStorage.setItem(key, serialized);
          temporaryDemo.current = null;
          setTemporary(false);
        } catch {
          temporaryDemo.current = serialized;
          setTemporary(true);
        }
      } else {
        if (!auth) throw Error("Supabase configuration required");
        const {
          data: { session },
        } = await auth.auth.getSession();
        if (!session) {
          set(undefined);
          return;
        }
        const res = await fetch("/api/desk", {
          method: "POST",
          headers: { Authorization: "Bearer " + session.access_token },
          body: JSON.stringify(x),
        });
        const json = await res.json();
        if (
          json.error &&
          ((!res.ok && res.status === 401) ||
            json.error.includes("administrator"))
        )
          set(undefined);
        if (json.error) throw Error(json.error);
        setUser(json.user);
        s = json.s;
      }
      set(s);
      U(dt().toFormat("HH:mm"));
      if (x.action) {
        open();
        N("Saved");
        Q("");
      }
      after?.(s);
    } catch (e) {
      E((e as Error).message);
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    function restore() {
      const params = new URLSearchParams(location.search);
      P(
        Math.max(
          0,
          pages.findIndex((p) => p.toLowerCase() === params.get("view")),
        ),
      );
      F(params.get("filter") || "All");
      H(params.get("channel") || "");
      A(params.get("agent") || "");
      Q("");
      open();
    }
    restore();
    window.addEventListener("popstate", restore);
    const subscription = auth?.auth.onAuthStateChange((event, session) => {
      if (
        event === "PASSWORD_RECOVERY" ||
        (session?.user.invited_at && !session.user.user_metadata.password_set)
      )
        L("Set password");
      if (event === "SIGNED_OUT") {
        set(undefined);
        open();
      }
    });
    if (!demo && location.hash.includes("access_token")) L("Set password");
    run();
    const timer = setInterval(() => {
      if (!document.hidden && !document.querySelector("dialog,[role=dialog]"))
        run();
    }, 60000);
    function keys(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        search.current?.focus();
      }
    }
    window.addEventListener("keydown", keys);
    return () => {
      subscription?.data.subscription.unsubscribe();
      clearInterval(timer);
      window.removeEventListener("popstate", restore);
      window.removeEventListener("keydown", keys);
    };
  }, []);
  useEffect(() => {
    if (!data || location.protocol === "file:") return;
    const url = new URL(location.href);
    for (const [k, v] of Object.entries({
      view: pages[page].toLowerCase(),
      filter,
      channel: ch,
      agent,
    }))
      v ? url.searchParams.set(k, v) : url.searchParams.delete(k);
    history.replaceState(null, "", url);
  }, [page, filter, ch, agent, !!data]);
  if (!data || login === "Set password")
    return (
      <main className="login">
        <form
          className="panel"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!auth) return;
            const f = Object.fromEntries(new FormData(e.currentTarget)) as Data;
            const { error } =
              login === "Set password"
                ? await auth.auth.updateUser({
                    password: f.password,
                    data: { password_set: true },
                  })
                : login === "Reset password"
                  ? await auth.auth.resetPasswordForEmail(f.email)
                  : await auth.auth.signInWithPassword({
                      email: f.email,
                      password: f.password,
                    });
            if (error) return E(error.message);
            if (login === "Reset password") return E("Check your inbox");
            L("Sign in");
            run();
          }}
        >
          <BrandLogo />
          <h1>Operations Desk</h1>
          {!demo && auth && (
            <>
              {login !== "Set password" && (
                <Field k="email" label="Email" type="email" required />
              )}
              {login !== "Reset password" && (
                <Field k="password" label="Password" type="password" required />
              )}
              <button className="primary">{login}</button>
              <button
                type="button"
                onClick={() =>
                  L(login === "Sign in" ? "Reset password" : "Sign in")
                }
              >
                {login === "Sign in" ? "Forgot password?" : "Sign in"}
              </button>
            </>
          )}
          {err && <p role="alert">{err}</p>}
          {err && auth && (
            <button
              type="button"
              onClick={async () => {
                await auth.auth.signOut();
                location.reload();
              }}
            >
              Clear session
            </button>
          )}
        </form>
      </main>
    );
  const s = data,
    u = get(s.profiles, user),
    admin = u.role === "Admin",
    now = dt(),
    today = now.startOf("day"),
    client = (r: Row) => get(s.clients, r.client),
    booking = (r: Row) => s.bookings.find((b) => b.id === r.booking);
  const match = (...values: unknown[]) =>
    JSON.stringify(values).toLowerCase().includes(q.toLowerCase());
  const sorted = s.reminders.slice().sort((a, b) => a.due.localeCompare(b.due));
  const due = (r: Row) => r.status === "Due",
    late = (r: Row) => due(r) && dt(r.due) < today;
  const flights = s.bookings
    .filter(
      (b) =>
        !client(b).archived &&
        ["Confirmed", "Ticket issued"].includes(b.status) &&
        b.departure &&
        dt(b.departure) >= now &&
        dt(b.departure) < now.plus({ days: 7 }),
    )
    .sort((a, b) => a.departure.localeCompare(b.departure));
  function fits(r: Row, f: string) {
    return (
      f === "All" ||
      (f === metrics[0]
        ? due(r) && !late(r)
        : f === metrics[1]
          ? late(r)
          : f === metrics[3]
            ? r.status === "Opened"
            : f === metrics[2]
              ? false
              : r.status === f)
    );
  }
  const counts = metrics.map((m, i) =>
    i === 2 ? flights.length : sorted.filter((r) => fits(r, m)).length,
  );
  const list = sorted.filter(
    (r) =>
      fits(r, filter) &&
      (!ch || r.channel === ch) &&
      (!agent || agent === client(r).owner) &&
      match(r, client(r), booking(r)),
  );
  function nav(p: number) {
    const Icon = icons[p];
    return (
      <button
        key={p}
        title={pages[p]}
        className={page === p ? "active" : ""}
        onClick={() => go(p)}
      >
        <Icon />
        {pages[p] === "Overview" ? (
          <span>Overview</span>
        ) : (
          <span>{pages[p]}</span>
        )}
        {p === 3 && counts[0] + counts[1] > 0 && (
          <small>{counts[0] + counts[1]}</small>
        )}
      </button>
    );
  }
  function header(title: string, p: number) {
    return (
      <div className="between section">
        <h2>{title}</h2>
        <button className="link" onClick={() => go(p)}>
          View all <ArrowRight size={16} />
        </button>
      </div>
    );
  }
  function empty(title: string) {
    return <p className="empty">{title}</p>;
  }
  function avatar(name: string) {
    return (
      <span className={"avatar tone" + (name.charCodeAt(0) % 5)}>
        {initials(name)}
      </span>
    );
  }
  function row(
    title: string,
    sub: string,
    click: () => void,
    icon?: ReactNode,
    end?: string,
  ) {
    return (
      <button className="row" onClick={click}>
        {icon}
        <span className="grow">
          {title}
          <small>{sub}</small>
        </span>
        {end && <small>{end}</small>}
        <ChevronRight size={16} />
      </button>
    );
  }
  function reminder(r: Row) {
    const c = client(r),
      b = booking(r),
      Icon = [MessageCircle, MessageSquare, Mail][channels.indexOf(r.channel)];
    return (
      <button
        key={r.id}
        className="task"
        onClick={() => open("Reminder", r.id)}
      >
        {avatar(c.name)}
        <span className="grow">
          {c.name}
          <small>
            {r.name}
            {b ? " · " + b.destination : ""}
            {!due(r) && live(r) && " · " + dt(r.due).toFormat("d LLL, HH:mm")}
          </small>
        </span>
        <span
          className={
            "badge " +
            (late(r) || r.status === "Failed" ? "red" : due(r) ? "amber" : "")
          }
        >
          {late(r)
            ? "Overdue"
            : due(r)
              ? dt(r.due).toFormat("HH:mm")
              : r.status}
        </span>
        <span className={"channel " + r.channel} title={r.channel}>
          <Icon size={17} />
          <span>{r.channel}</span>
        </span>
        <ChevronRight size={16} />
      </button>
    );
  }
  function activity(rows: Row[]) {
    return rows.length
      ? rows.map((r) => (
          <div key={r.id} className="row">
            <History size={17} />
            <span>
              {r.name}
              <small>
                {r.actor} · {dt(r.at).toFormat("dd LLL, HH:mm")}
              </small>
            </span>
          </div>
        ))
      : empty("No activity yet");
  }
  function trips(rows: Row[]) {
    return rows.length
      ? rows.map((b) =>
          row(
            b.origin + " → " + b.destination,
            client(b).name + " · " + b.reference,
            () => open("Booking", b.id),
            <span className="date">
              {dt(b.departure, b.departureZone).toFormat("dd")}
              <small>{dt(b.departure, b.departureZone).toFormat("LLL")}</small>
            </span>,
            dt(b.departure, b.departureZone).toFormat("HH:mm"),
          ),
        )
      : empty("No upcoming departures");
  }
  const queue = list.filter(
    (r) => due(r) || r.status === "Opened" || r.status === "Failed",
  );
  const formRow: Row = (
    {
      Client: s.clients,
      Booking: s.bookings,
      Reminder: s.reminders,
      Template: s.message_templates,
      Rule: s.reminder_rules,
      Staff: s.profiles,
      Business: s.business_settings,
      Profile: s.clients,
    } as Record<string, Row[]>
  )[modal]?.find((r) => r.id === id) || { id: "" };
  const a = formRow;
  function field(
    k: string,
    label: string,
    type = "text",
    opts?: (string | string[])[],
    required = false,
    val = a[k],
  ) {
    return (
      <Field
        k={k}
        label={label}
        type={type}
        options={opts}
        value={val}
        required={required}
      />
    );
  }
  const people = s.clients
    .filter((c) => !c.archived)
    .map((c) => [c.id, c.name]);
  function action(next: string, hours = "") {
    if (busy) return;
    if (next === "Cancelled" && !confirm("Cancel this reminder?")) return;
    const preview: Data =
      next === "Opened"
        ? {
            expectedBody: render(s, a),
            expectedChannel: a.channel,
            expectedRecipient:
              a.channel === "Email" ? client(a).email : client(a).phone,
          }
        : {};
    run(
      { action: "reminder", id, status: a.status, next, hours, ...preview },
      (fresh) => {
        if (next !== "Opened") return;
        const r = get(fresh.reminders, id),
          body = encodeURIComponent(r.snapshot);
        open("Reminder", id);
        if (demo) {
          N("Demo only · Composer simulated");
          return;
        }
        const url =
          r.channel === "WhatsApp"
            ? "https://wa.me/" + r.recipient.slice(1) + "?text=" + body
            : r.channel === "SMS"
              ? "sms:" +
                r.recipient +
                (/iPhone|iPad/.test(navigator.userAgent) ? "&" : "?") +
                "body=" +
                body
              : "mailto:" + r.recipient + "?body=" + body;
        location.assign(url);
      },
    );
  }
  function detail() {
    const c = client(a),
      ok = eligible(c, a.channel),
      body =
        (due(a) || a.status === "Scheduled" || a.status === "Snoozed"
          ? render(s, a)
          : a.snapshot) || render(s, a),
      valid = ok && !/[{}]/.test(body);
    return (
      <>
        <h3>{c.name}</h3>
        <p>
          {a.name} · {dt(a.due).toFormat("dd LLL yyyy, HH:mm")} CAT
        </p>
        <p>
          {a.channel} ·{" "}
          {((a.status === "Opened" || !live(a)) && a.recipient) ||
            (a.channel === "Email" ? c.email : c.phone)}{" "}
          · {a.delivery || a.status}
        </p>
        {booking(a) && (
          <button onClick={() => open("Booking", a.booking)}>
            Booking {booking(a)?.reference} <ChevronRight />
          </button>
        )}
        <blockquote>{body}</blockquote>
        {!valid && (
          <p role="alert">
            Check consent, contact details and template fields.
          </p>
        )}
        {a.status === "Opened" && a.snapshot && a.snapshot !== render(s, a) && (
          <p role="alert">
            The message changed after opening. Confirm only if the original was
            sent. Choose Not sent to review the new text.
          </p>
        )}
        {valid && live(a) && (
          <button
            onClick={() =>
              Promise.resolve()
                .then(() => navigator.clipboard.writeText(body))
                .then(() => N("Copied"))
                .catch(() => E("Select the text above to copy manually"))
            }
          >
            Copy message
          </button>
        )}
        {due(a) && !a.delivery && (
          <button
            disabled={!valid || busy}
            className="primary"
            onClick={() => action("Opened")}
          >
            Open {a.channel}
          </button>
        )}
        {a.status === "Opened" && (
          <>
            <button
              className="primary"
              disabled={busy}
              onClick={() => action("Sent confirmed")}
            >
              Yes, mark as sent
            </button>
            <button onClick={() => action("Due")}>Not sent</button>
          </>
        )}
        {(due(a) || a.status === "Opened") && (
          <div className="flex gap-3">
            <button onClick={() => action("Snoozed", "1")}>
              Snooze 1 hour
            </button>
            <button onClick={() => action("Snoozed", "24")}>
              Snooze 1 day
            </button>
          </div>
        )}
        {live(a) && (
          <button className="danger" onClick={() => action("Cancelled")}>
            Cancel reminder
          </button>
        )}
        {a.delivery && <p>Check the provider record before following up.</p>}
        {(a.status === "Failed" ||
          a.delivery === "Review required" ||
          a.delivery === "Check provider") && (
          <button onClick={() => open("Custom", a.client)}>
            Create follow-up
          </button>
        )}
        {activity(s.activity_events.filter((e) => e.record === id))}
      </>
    );
  }
  function channelPicker() {
    return (
      <fieldset>
        <legend>Reminder channels</legend>
        <small>
          {modal === "Rule"
            ? "Leave all unchecked to use each client’s preferred channel."
            : "Select one or more channels. Each gets its own reminder."}
        </small>
        {channels.map((ch) => (
          <label className="checkbox" key={ch}>
            <input
              type="checkbox"
              name="channels"
              value={ch}
              defaultChecked={
                modal === "Rule"
                  ? a.channels?.split(",").includes(ch)
                  : ch ===
                    (s.clients.find((c) => c.id === id)?.preferred ||
                      "WhatsApp")
              }
            />
            {ch} {ch === "Email" && modal === "Rule" ? "" : " · manual"}
          </label>
        ))}
      </fieldset>
    );
  }
  function editor() {
    return (
      <form
        key={modal + id}
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) return;
          const form = new FormData(e.currentTarget);
          const values = Object.fromEntries(form) as Data;
          if (modal === "Custom" || modal === "Rule")
            values.channels = form.getAll("channels").join(",");
          if (
            values.archived &&
            !a.archived &&
            !confirm("Archive this client and cancel all their open reminders?")
          )
            return;
          if (
            values.status === "Cancelled" &&
            a.status !== "Cancelled" &&
            !confirm("Cancel this booking and its open travel reminders?")
          )
            return;
          if (
            modal === "Rule" &&
            !confirm("Recalculate open reminders using this rule?")
          )
            return;
          run({
            ...values,
            id: a.id,
            action:
              (
                {
                  "New booking": "booking",
                  Business: "settings",
                  Staff: "profile",
                } as Data
              )[modal] || modal.toLowerCase(),
          });
        }}
      >
        {modal === "Client" && (
          <>
            {field("name", "Full name", "text", undefined, true)}
            {field("phone", "Phone (+265)")}
            {field("email", "Email", "email")}
            {field("preferred", "Preferred channel", "text", channels)}
            {u.role !== "Agent" &&
              field(
                "owner",
                "Consultant",
                "text",
                s.profiles.filter((p) => p.active).map((p) => [p.id, p.name]),
                true,
                a.owner || user,
              )}
            <h3>Communication consent</h3>
            {channels.map((k) => (
              <div key={k}>{field(k, k, "checkbox")}</div>
            ))}
            {field("optout", "Opt out of all channels", "checkbox")}
            {field("notes", "Notes", "area")}
            {id &&
              field(
                "archived",
                "Archive and cancel open reminders",
                "checkbox",
              )}
          </>
        )}
        {["Booking", "New booking"].includes(modal) && (
          <>
            {field(
              "client",
              "Client",
              "text",
              a.id ? [[a.client, client(a).name]] : people,
              true,
              a.client || id,
            )}
            {field("reference", "Booking reference", "text", undefined, true)}
            {field("status", "Status", "text", states)}
            {field("origin", "Origin")}
            {field("destination", "Destination")}
            {["departure", "return"].map((k) => (
              <div key={k}>
                {field(
                  k,
                  k === "departure" ? "Departure" : "Return",
                  "datetime-local",
                  undefined,
                  false,
                  a[k] ? dt(a[k], a[k + "Zone"]).toFormat(dateInput) : "",
                )}
                {field(
                  k + "Zone",
                  "Time zone",
                  "text",
                  Intl.supportedValuesOf("timeZone"),
                  true,
                  a[k + "Zone"] || zone,
                )}
              </div>
            ))}
            {field("airline", "Airline")}
            {field("ticket", "Ticket number")}
            {field(
              "count",
              "Travellers",
              "number",
              undefined,
              true,
              a.count || "1",
            )}
            {field("notes", "Notes", "area")}
            {a.id && field("reason", "Correction reason (if reversing status)")}
          </>
        )}
        {modal === "Custom" && (
          <>
            {field("client", "Client", "text", people, true, id)}
            {field("name", "Reminder title")}
            {field(
              "due",
              "Due in Blantyre",
              "datetime-local",
              undefined,
              true,
              now.toFormat(dateInput),
            )}
            {channelPicker()}
            {field("body", "Message", "area")}
          </>
        )}
        {modal === "Rule" && (
          <>
            <h3>{a.name}</h3>
            {field(
              "hours",
              "Hours from " + a.event + " (negative for before)",
              "number",
            )}
            {field("enabled", "Enabled", "checkbox")}
            {channelPicker()}
            {field("automatic", "Automate eligible email", "checkbox")}
          </>
        )}
        {modal === "Template" && (
          <>
            <h3>{a.name}</h3>
            <label>
              Message
              <textarea
                name="body"
                defaultValue={a.body}
                onChange={(e) => T(e.target.value)}
              />
            </label>
            <small>{variables.map((k) => "{{" + k + "}}").join(" ")}</small>
            <blockquote>
              {(draft || a.body).replace(
                /{{(\w+)}}/g,
                (m, k) =>
                  [
                    "Grace",
                    "TP-240",
                    "Lilongwe",
                    "Dubai",
                    "12 June",
                    "10:30 CAT",
                    "20 June",
                    "18:00 GST",
                    "Emirates",
                    u.name,
                    "+265…",
                  ][variables.indexOf(k)] || m,
              )}
            </blockquote>
          </>
        )}
        {modal === "Business" && (
          <>
            {field("name", "Business name")}
            {field("phone", "Business phone")}
            {field("automation", "Enable approved email rules", "checkbox")}
            <small>Requires verified sender and server activation.</small>
          </>
        )}
        {modal === "Invite" && (
          <>
            {field("name", "Staff name")}
            {field("email", "Email", "email")}
          </>
        )}
        {modal === "Staff" && (
          <>
            <h3>{a.name}</h3>
            {field("role", "Access", "text", ["Admin", "Manager", "Agent"])}
            {field("active", "Active", "checkbox")}
          </>
        )}
        <Button disabled={busy}>
          {busy ? "Saving…" : modal === "Invite" ? "Send invitation" : "Save"}
        </Button>
      </form>
    );
  }
  function calendar() {
    const unit = mode === "Month" ? "month" : mode === "Week" ? "week" : "day",
      start = day.startOf(unit),
      n = unit === "month" ? day.daysInMonth! : unit === "week" ? 7 : 1;
    return (
      <div className="panel">
        <div className="between wrap">
          <button
            aria-label="Previous"
            onClick={() => D(day.minus({ [unit]: 1 }))}
          >
            <ChevronLeft />
          </button>
          <h3>{day.toFormat("dd LLL yyyy")}</h3>
          <button aria-label="Next" onClick={() => D(day.plus({ [unit]: 1 }))}>
            <ChevronRight />
          </button>
          <select value={mode} onChange={(e) => V(e.target.value)}>
            {["Month", "Week", "Day"].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>
        <div className={unit === "day" ? "" : "calendar"}>
          {Array.from({ length: n }, (_, i) => {
            const d = start.plus({ days: i }),
              same = (str: string) => str && dt(str).hasSame(d, "day");
            return (
              <div
                key={i}
                style={{ gridColumnStart: i === 0 ? d.weekday : undefined }}
              >
                <button
                  onClick={() => {
                    D(d);
                    V("Day");
                  }}
                >
                  {d.toFormat("ccc dd")}
                </button>
                {s.bookings
                  .filter(
                    (b) => !client(b).archived && b.status !== "Cancelled",
                  )
                  .map((b) =>
                    ["departure", "return"].map(
                      (k) =>
                        same(b[k]) && (
                          <button
                            key={k + b.id}
                            onClick={() => open("Booking", b.id)}
                          >
                            {k} · {client(b).name}
                          </button>
                        ),
                    ),
                  )}
                {list
                  .filter((r) => same(r.due) && live(r))
                  .map((r) => (
                    <button key={r.id} onClick={() => open("Reminder", r.id)}>
                      {dt(r.due).toFormat("HH:mm")} {client(r).name} · {r.name}
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  const results = (
    <>
      {s.clients
        .filter((c) => match(c))
        .map((c) =>
          row(
            c.name,
            (c.archived ? "Archived · " : "") + (c.phone || c.email),
            () => open("Profile", c.id),
            avatar(c.name),
            c.preferred,
          ),
        )}
    </>
  );
  const bookings = (rows: Row[]) =>
    rows.map((b) =>
      row(
        b.reference + " · " + b.destination,
        client(b).name +
          " · " +
          (b.departure
            ? dt(b.departure, b.departureZone).toFormat("dd LLL yyyy")
            : b.origin),
        () => open("Booking", b.id),
        <Plane />,
        b.status,
      ),
    );
  const add = page === 1 ? "Client" : page === 2 ? "Booking" : "Custom";
  return (
    <div className={collapsed ? "desk collapsed" : "desk"}>
      <a className="skip" href="#work">
        Skip to work
      </a>
      <aside>
        <div className="brand">
          <BrandLogo />
          <small>Operations Desk</small>
        </div>
        <nav>{pages.slice(0, 7).map((_, i) => nav(i))}</nav>
        <div className="bottom">
          {nav(7)}
          <button onClick={() => open("Account")}>
            {avatar(u.name)}
            <span>
              {u.name}
              <small>{u.role}</small>
            </span>
          </button>
        </div>
      </aside>
      <main>
        <header>
          <BrandLogo compact />
          <button
            className="toggle"
            aria-label="Toggle sidebar"
            onClick={() => C(!collapsed)}
          >
            <PanelLeft />
          </button>
          <label className="search">
            <Search />
            <input
              ref={search}
              placeholder="Search clients, bookings…"
              value={q}
              onChange={(e) => Q(e.target.value)}
            />
            <kbd>⌘ K</kbd>
          </label>
          <div className="grow" />
          {demo && <small>Demo</small>}
          <button
            aria-label="Notifications"
            className="bell"
            onClick={() => go(3, counts[1] ? metrics[1] : metrics[0])}
          >
            <Bell />
            {counts[0] + counts[1] > 0 && <i />}
          </button>
          <button onClick={() => open("Account")}>
            {avatar(u.name)}
            <ChevronDown size={15} />
          </button>
        </header>
        <div id="work">
          {temporary && (
            <p role="status">
              Browser storage unavailable. Demo changes last only in this tab.
            </p>
          )}
          <div className="between heading">
            <div>
              <h1>{q ? "Search results" : pages[page]}</h1>
              <p>{now.toFormat("cccc, d LLLL yyyy")}</p>
            </div>
            {page < 5 && (
              <button
                className="primary"
                onClick={() => open(!people.length ? "Client" : add)}
              >
                <Plus />
                {!people.length
                  ? "Add client"
                  : add === "Custom"
                    ? "Add reminder"
                    : "Add " + add.toLowerCase()}
              </button>
            )}
          </div>
          {!modal && err && <p role="alert">{err}</p>}
          {!modal && notice && (
            <button onClick={() => N("")}>
              <Check />
              {notice}
              <X />
            </button>
          )}
          {q ? (
            <div className="panel">
              {results}
              {bookings(s.bookings.filter((b) => match(b, client(b))))}
              {list.map(reminder)}
              {empty("End of results")}
            </div>
          ) : (
            <>
              {page === 0 && (
                <>
                  <div className="metrics">
                    {metrics.map((m, i) => {
                      const Icon = [
                        CalendarClock,
                        Clock3,
                        PlaneTakeoff,
                        AlarmClockCheck,
                      ][i];
                      return (
                        <button key={m} onClick={() => go(i === 2 ? 2 : 3, m)}>
                          <span className="metricIcon">
                            <Icon />
                          </span>
                          <ArrowRight className="arrow" />
                          <strong>{counts[i]}</strong>
                          {m}
                        </button>
                      );
                    })}
                  </div>
                  <div className="columns">
                    <section className="panel">
                      {header("Today’s reminders", 3)}
                      <div className="tabs">
                        {["All", metrics[1], metrics[0], metrics[3]].map(
                          (f) => (
                            <button
                              key={f}
                              className={filter === f ? "chosen" : ""}
                              onClick={() => F(f)}
                            >
                              {f === metrics[3] ? "Unconfirmed" : f}
                            </button>
                          ),
                        )}
                      </div>
                      {queue.length
                        ? queue.slice(0, 9).map(reminder)
                        : empty("No reminders in this view")}
                    </section>
                    <div>
                      <section className="panel">
                        {header("Upcoming departures", 2)}
                        {trips(flights.slice(0, 3))}
                      </section>
                      <section className="panel">
                        {header("Recent activity", 6)}
                        {activity(s.activity_events.slice(0, 3))}
                      </section>
                    </div>
                  </div>
                </>
              )}
              {page === 1 && (
                <section className="panel">
                  {results}
                  {!s.clients.length && empty("Add your first client")}
                </section>
              )}
              {page === 2 && (
                <section className="panel">
                  {filter === metrics[2]
                    ? trips(flights)
                    : bookings(s.bookings)}
                  {!s.bookings.length && empty("No bookings yet")}
                </section>
              )}
              {page === 3 && (
                <section className="panel">
                  <div className="filters">
                    <select
                      aria-label="Status"
                      value={filter}
                      onChange={(e) => F(e.target.value)}
                    >
                      {[
                        "All",
                        metrics[0],
                        metrics[1],
                        metrics[3],
                        "Scheduled",
                        "Snoozed",
                        "Completed",
                        "Cancelled",
                        "Failed",
                      ].map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Channel"
                      value={ch}
                      onChange={(e) => H(e.target.value)}
                    >
                      <option value="">All channels</option>
                      {channels.map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Agent"
                      value={agent}
                      onChange={(e) => A(e.target.value)}
                    >
                      <option value="">All staff</option>
                      {s.profiles.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {list.length
                    ? list.map(reminder)
                    : empty("No matching reminders")}
                </section>
              )}
              {page === 4 && calendar()}
              {page === 5 && (
                <section className="panel">
                  {s.message_templates.map((t) =>
                    row(
                      t.name,
                      t.body,
                      () => open("Template", t.id),
                      <FileText />,
                      "v" + t.version,
                    ),
                  )}
                </section>
              )}
              {page === 6 && (
                <section className="panel">
                  {activity(s.activity_events)}
                </section>
              )}
              {page === 7 && (
                <section className="panel">
                  {row("My account", u.name, () => open("Account"))}
                  {admin && (
                    <>
                      {row(
                        "Business settings",
                        "Email automation " +
                          (s.business_settings[0].automation
                            ? "enabled"
                            : "paused"),
                        () => open("Business", "desk"),
                      )}
                      <h2>Team</h2>
                      {s.profiles.map((p) =>
                        row(
                          p.name,
                          p.role + (p.active ? "" : " · Disabled"),
                          () => open(p.id === user ? "Account" : "Staff", p.id),
                        ),
                      )}
                      {!demo && (
                        <button onClick={() => open("Invite")}>
                          Invite staff
                        </button>
                      )}
                      <h2>Reminder rules</h2>
                      {s.reminder_rules.map((r) =>
                        row(
                          r.name,
                          r.hours +
                            "h from " +
                            r.event +
                            " · " +
                            (r.channels?.split(",").join(", ") ||
                              "Client preference"),
                          () => open("Rule", r.id),
                          null,
                          r.enabled ? "Enabled" : "Off",
                        ),
                      )}
                    </>
                  )}
                </section>
              )}
            </>
          )}
          <footer>
            Updated {updated} CAT · Africa/Blantyre{" "}
            <button onClick={() => run()}>Refresh</button>
          </footer>
        </div>
      </main>
      <nav className="mobile">
        {nav(0)}
        {nav(1)}
        {nav(3)}
        <button onClick={() => open("More")}>
          <Ellipsis />
          More
        </button>
      </nav>
      <Dialog.Root
        open={!!modal}
        onOpenChange={(v) => {
          if (!v) open();
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content className="dialog" aria-describedby={undefined}>
            <div className="between">
              <Dialog.Title>
                {modal === "Custom" ? "Add reminder" : modal}
              </Dialog.Title>
              <Dialog.Close aria-label="Close">
                <X />
              </Dialog.Close>
            </div>
            {modal === "More" ? (
              [2, 4, 5, 6, 7].map(nav)
            ) : modal === "Account" ? (
              <>
                <h3>
                  {u.name} · {u.role}
                </h3>
                {demo ? (
                  <>
                    <p>
                      {temporary
                        ? "Changes last only until this tab closes."
                        : "Demo data is stored in this browser."}{" "}
                      Use fictional records only. Sending is simulated.
                    </p>
                    <button
                      className="danger"
                      onClick={() => {
                        if (
                          confirm(
                            "Reset all demo changes in this browser and restore the sample records?",
                          )
                        ) {
                          temporaryDemo.current = JSON.stringify(sample());
                          go(0);
                          run();
                        }
                      }}
                    >
                      Reset demo data
                    </button>
                  </>
                ) : (
                  <button
                    onClick={async () => {
                      await auth?.auth.signOut();
                      location.reload();
                    }}
                  >
                    <LogOut />
                    Sign out
                  </button>
                )}
              </>
            ) : modal === "Reminder" ? (
              detail()
            ) : modal === "Profile" ? (
              <>
                <h3>{a.name}</h3>
                <p>
                  {a.phone} · {a.email}
                </p>
                <p>{a.notes}</p>
                <p>
                  Consultant · {s.profiles.find((p) => p.id === a.owner)?.name}
                </p>
                <p>
                  Consent · {channels.filter((k) => a[k]).join(", ") || "None"}
                </p>
                <button onClick={() => open("Client", a.id)}>
                  Edit client
                </button>
                {!a.archived && (
                  <>
                    <button onClick={() => open("New booking", a.id)}>
                      Add booking
                    </button>
                    <button onClick={() => open("Custom", a.id)}>
                      Add reminder
                    </button>
                  </>
                )}
                <h3>Travel history</h3>
                {bookings(s.bookings.filter((b) => b.client === a.id))}
                {sorted.filter((r) => r.client === a.id).map(reminder)}
                {activity(s.activity_events.filter((e) => e.client === a.id))}
              </>
            ) : modal === "Template" && !admin ? (
              <p>{a.body}</p>
            ) : (
              editor()
            )}
            {err && <p role="alert">{err}</p>}
            {notice && <p>{notice}</p>}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
