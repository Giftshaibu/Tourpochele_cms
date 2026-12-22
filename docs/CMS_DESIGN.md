# Tourpochele CMS Design Authority

Status: Approved starting specification  
Product: Tourpochele Operations Desk  
Repository: `tourpochele-cms`  
Brand reference: `Giftshaibu/navigators-hub`  
Last updated: 2026-12-22, Africa/Blantyre

## 1. Purpose

This document is the visual authority for the Tourpochele internal client and reminder dashboard. It adapts the established Tourpochele brand into a compact operational product without copying the public website page layouts.

The CMS should help staff understand what needs attention, contact a client quickly, and record what happened. It must feel like Tourpochele: clear, warm, competent and human.

## 2. Product Positioning

Working product name: **Tourpochele Operations Desk**.

The interface is a travel operations workspace, not a generic admin template. It should communicate:

> Every client, booking and follow-up is visible and handled.

### Personality

- Professional and reassuring
- Fast without feeling rushed
- Premium without unnecessary decoration
- Human rather than automated or anonymous
- Clear for staff with different levels of technical experience
- Mobile-friendly for work done away from a desk

### Anti-patterns

- Generic blue SaaS dashboards
- Cold grey pages with tiny text
- Excessive graphs with no operational purpose
- Glassmorphism, heavy gradients or glowing controls
- Large marketing headlines inside dense work screens
- Too many badges, labels or decorative metrics
- Hidden actions that require hover
- Claiming a message was sent merely because another app was opened

## 3. Design Relationship to the Public Website

The CMS must reuse the public Tourpochele brand language:

- Orange as the main action colour
- Warm cream canvas
- White rounded cards
- Near-black text
- Manrope headings
- Inter body and interface text
- Bricolage Grotesque Accent for rare orange editorial phrases
- Subtle compass, route and airplane motifs
- Strong contrast, generous spacing and practical trust signals

The CMS must not reuse the public website's oversized hero scale. Operational pages need compact information density and predictable scanning.

## 4. Design Tokens

### Colours

```yaml
colors:
  primary: "#FE6601"
  primary_hover: "#FF7A24"
  primary_active: "#D94E00"
  primary_pale: "#FFF1E8"
  primary_soft: "#FFE0CC"

  ink: "#0E0F0C"
  ink_deep: "#1D160F"
  body: "#45413D"
  muted: "#7C7772"

  canvas: "#FFFFFF"
  canvas_soft: "#F4EFE8"
  canvas_warm: "#FFF8F2"
  border: "rgba(14, 15, 12, 0.12)"
  border_strong: "rgba(14, 15, 12, 0.22)"

  success: "#2EAD4B"
  success_pale: "#EAF8EE"
  warning: "#E9A400"
  warning_pale: "#FFF4CC"
  error: "#D03238"
  error_pale: "#FDEBED"
  info: "#2563EB"
  info_pale: "#EAF1FF"

  dark: "#0E0F0C"
  dark_text: "#FFF8F2"
```

Orange is reserved for Tourpochele actions, focus and priority. Status colours communicate state and must not be replaced with orange indiscriminately.

### Typography

```yaml
typography:
  page_title:
    font: "Manrope, Inter, system-ui, sans-serif"
    desktop: "32px"
    mobile: "26px"
    weight: 800
    line_height: 1.1

  section_title:
    font: "Manrope, Inter, system-ui, sans-serif"
    size: "20px"
    weight: 800
    line_height: 1.2

  card_title:
    font: "Manrope, Inter, system-ui, sans-serif"
    size: "17px"
    weight: 750
    line_height: 1.25

  body:
    font: "Inter, system-ui, sans-serif"
    size: "15px"
    weight: 400
    line_height: 1.5

  label:
    font: "Inter, system-ui, sans-serif"
    size: "13px"
    weight: 600
    line_height: 1.35

  number:
    font: "Manrope, Inter, system-ui, sans-serif"
    size: "30px"
    weight: 800
    numeric_style: "tabular-nums"
```

Use the italic Bricolage accent only for short orange phrases in onboarding, empty states or major dashboard introductions. Never use it for tables, form labels or routine status text.

### Radius and elevation

```yaml
radius:
  input: "14px"
  card: "24px"
  signature_card: "32px"
  button: "999px"
  pill: "999px"

shadow:
  default: "0 8px 24px rgba(14, 15, 12, 0.05)"
  raised: "0 14px 38px rgba(14, 15, 12, 0.09)"
```

Prefer borders and surface contrast over heavy shadows.

### Spacing

Use a 4px base scale: 4, 8, 12, 16, 20, 24, 32, 40 and 48px.

- Page gutters: 16px mobile, 24px tablet, 32px desktop
- Card padding: 18px mobile, 24px desktop
- Section gap: 24px mobile, 32px desktop
- Control height: at least 44px

## 5. Application Shell

### Desktop

- Dark left sidebar, 248px expanded and 76px collapsed
- Tourpochele mark and Operations Desk label at the top
- Primary navigation in the middle
- User, help and sign-out controls at the bottom
- Warm main canvas with a sticky page header
- Content maximum width of approximately 1600px

The sidebar may use orange only for the active route and focus state. It should not become an orange wall.

### Mobile

- Compact top bar with page title and profile/menu action
- Four-item bottom navigation: Home, Clients, Reminders and More
- Primary page action may use a floating or sticky bottom action when useful
- No desktop sidebar squeezed into a drawer by default; the More sheet holds secondary destinations
- Bottom navigation must not cover content or modal actions

## 6. Core Surfaces

### Summary cards

Summary cards display one number, one label and optional short context. They must not become miniature reports.

Recommended dashboard summaries:

- Reminders due today
- Upcoming departures
- Overdue reminders
- Awaiting confirmation

### Work queue cards

The reminder queue is the visual centre of the product. Each card should show:

- Client name
- Reminder reason
- Booking context
- Due date/time
- Channel availability
- Current status
- One primary action
- Secondary actions in a visible menu

The primary action changes with state. A due WhatsApp reminder uses **Open WhatsApp**. A completed item uses **View activity** rather than another send action.

### Tables

Use tables for wide desktop comparisons and lists. On small screens, convert rows into structured cards rather than forcing horizontal scrolling, except where the table is intrinsically comparative.

- Left-align names and descriptive text
- Use tabular numerals for dates and times
- Keep row actions visible
- Use sticky headers only when the list is long
- Preserve a minimum 44px action target

### Forms

- Labels stay above fields
- Required fields are identified in text, not colour alone
- Help text explains unfamiliar travel or communication fields
- Group related booking fields under clear section headings
- Use progressive disclosure for advanced itinerary details
- Never clear a form after a failed save

## 7. Status Language

Use status names consistently across the interface and database.

### Reminder status

- `scheduled`: created for a future time
- `due`: ready for staff action
- `opened`: external composer opened but sending is unconfirmed
- `sent_confirmed`: staff confirmed the message was sent
- `snoozed`: postponed to a defined time
- `completed`: no further reminder action is required
- `cancelled`: intentionally stopped
- `failed`: an automated channel returned a confirmed failure

Do not label a WhatsApp or SMS message as delivered unless an official provider confirms delivery.

### Booking status

- Enquiry
- Confirmed
- Ticket issued
- Travel completed
- Cancelled

## 8. Motion and Feedback

- Use 150–220ms transitions for colour, opacity and small position changes
- Avoid large card scaling on hover
- Respect `prefers-reduced-motion`
- Show immediate loading state after save/send actions
- Use toasts for confirmation, but keep important status visible on the page
- Destructive actions require confirmation and explain the consequence

## 9. Accessibility

- Target WCAG AA contrast
- Full keyboard access on desktop
- Visible orange focus ring with sufficient offset
- Semantic headings and landmarks
- Buttons must use action language
- Icon-only controls require accessible names
- Status must never rely on colour alone
- Error summaries should link to invalid fields
- Touch targets must be at least 44x44px
- Dates should be readable and use Africa/Blantyre as the operational default unless the booking needs another time zone

## 10. Content Style

Write short, practical copy.

Preferred:

- `3 reminders need attention`
- `Open WhatsApp`
- `Mark as sent`
- `Flight departs tomorrow at 10:30`

Avoid:

- `Engage communication workflow`
- `Successfully actioned omnichannel touchpoint`
- Unverified claims about delivery

## 11. Design Acceptance Checklist

- Interface visibly belongs to Tourpochele
- Orange is purposeful rather than excessive
- Staff can identify the next task within five seconds
- One-click actions clearly state that another app will open
- Opened and confirmed-sent states remain distinct
- Mobile controls are comfortable on a 390px viewport
- Tablet works at 768px without compressed desktop patterns
- Desktop works at 1440px without excessive empty space
- Long Malawian names, destinations and booking references wrap safely
- No horizontal page overflow
- Keyboard focus and reduced motion are verified

## 12. Authority

For the CMS, this document owns visual decisions. The public website design documents are reference material only. Explicit owner instructions override this file and should be recorded here when they become durable design decisions.
