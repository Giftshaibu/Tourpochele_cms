import { initial, dt, channels, Row, stamp, log } from "./engine";
export function sample() {
  const s = initial(),
    me = { id: "gift", name: "Gift Shaibu", role: "Admin", active: "yes" };
  s.profiles = [
    me,
    { id: "maria", name: "Maria Banda", role: "Agent", active: "yes" },
  ];
  const now = dt();
  [
    "Thandiwe Banda",
    "James Phiri",
    "Chikondi Mwale",
    "Sarah Mbewe",
    "Daniel Kamanga",
    "Grace Chirwa",
    "Peter Nyirenda",
    "Martha Tembo",
    "John Zulu",
    "Ellen Moyo",
    "Richard Kaluwa",
    "Mary Jere",
  ].forEach((name, i) => {
    const id = String(i),
      preferred = channels[[0, 1, 0, 2, 0, 1][i % 6]],
      c: Row = {
        id,
        name,
        phone: "+120255501" + (10 + i),
        email: "traveller" + i + "@example.invalid",
        preferred,
        owner: "gift",
        WhatsApp: "yes",
        Email: "yes",
        SMS: "yes",
      };
    const b = {
      id,
      client: id,
      reference: "TP-20" + (40 + i),
      origin: i % 3 ? "Lilongwe" : "Blantyre",
      destination: [
        "Johannesburg",
        "Dubai",
        "London",
        "Nairobi",
        "Lusaka",
        "Cape Town",
      ][i % 6],
      departure: now
        .plus({ days: i + 1 })
        .set({ hour: 8 + i, minute: 30 })
        .toUTC()
        .toISO()!,
      airline: i % 2 ? "Ethiopian Airlines" : "Malawi Airlines",
      count: "1",
      status: "Ticket issued",
      changed: stamp(),
    };
    s.clients.push(c);
    s.bookings.push(b);
    const t = s.message_templates[[5, 4, 2, 3, 5, 4][i % 6]];
    s.reminders.push({
      id,
      booking: id,
      client: id,
      name: t.name,
      rule: t.id,
      due: now
        .minus({ days: i < 2 ? 1 : 0, minutes: 12 - i })
        .toUTC()
        .toISO()!,
      channel: preferred,
      status: i > 9 ? "Opened" : "Due",
    });
    if (i < 4) log(s, me, "Added booking " + b.reference + " for " + name, b);
  });
  return s;
}
