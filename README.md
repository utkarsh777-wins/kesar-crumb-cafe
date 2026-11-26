# Kesar & Crumb

Sample bakery café site for Kesar & Crumb on Ramsar Road in Amritsar, near the Golden Temple. Guests can read the menu, ask in English, Hindi, or Punjabi, and hold a table. The live sample is [kesar-crumb-cafe.vercel.app](https://kesar-crumb-cafe.vercel.app).

<p align="center"><a href="https://kesar-crumb-cafe.vercel.app"><img src="docs/media/showcase-preview.webp" alt="Kesar & Crumb sample site walkthrough: menu, multilingual AI chat, table booking" width="800"></a></p>

Home is `/`. The menu is `/menu`, table booking is `/book`, and hours and visit notes are `/visit`. The chat is on every page.

The address, phone, and email in `content/cafe.json` are sample content. The footer says so. A ribbon at the top of every page says "Sample site".

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

## Environment

| Variable | Purpose |
| --- | --- |
| `LLM_PROVIDER` | `none`, `openai`, `groq`, `gemini`, or `openrouter`. `none` keeps the rule-based counter. |
| `LLM_API_KEY` | Server-only key. Never exposed to the browser. |
| `LLM_MODEL` | Optional model id. Each provider has a default when this is empty. |
| `BOOKING_WEBHOOK_URL` | Optional URL that receives each create and cancel as JSON. |
| `BOOKINGS_FILE` | Optional path for the local JSON book. Defaults to `data/bookings.json`. |
| `BOOKINGS_VIEW_SECRET` | Password for `/bookings`. The page stays closed until this is set. |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Digits with country code, for example `919876543210`. Adds WhatsApp links. |
| `NEXT_PUBLIC_SITE_URL` | Public URL of the deployed site, used for link previews. |

Leave `LLM_PROVIDER` as `none` when you have no key. The chat still answers from the menu and the saved bookings, and it will not invent a dish or a price. If a model is configured and its reply mentions a price that is not on the menu, that reply is dropped and the rule-based answer is used instead. A booking link is never rewritten by the model.

## Bookings

`POST /api/bookings` checks the floor (six two-tops, three four-tops, one communal six), 90-minute overlaps, the closed day, and the horizon, then writes the guest booking. Reads and writes go through a storage adapter:

- Local JSON at `data/bookings.json` (or `BOOKINGS_FILE`). On a read-only disk the adapter falls back to `/tmp/kesar-crumb-bookings.json`.
- If `BOOKING_WEBHOOK_URL` is set, the same event is POSTed. A failed webhook does not undo the local save.

On Vercel the filesystem is temporary. A booking saved there can disappear when the instance goes away, so set `BOOKING_WEBHOOK_URL` if the owner needs a copy that lasts. The guest can also send their reference on WhatsApp when `NEXT_PUBLIC_WHATSAPP_NUMBER` is set. There is no email sender.

`/bookings` lists guest rows after the secret matches. Floor holds used for availability are not listed.

### Google Sheets

Paste this into Extensions → Apps Script, save, then Deploy → New deployment → Web app. Execute as yourself, and allow anyone to access it. Put the web app URL in `BOOKING_WEBHOOK_URL`. Add a header row in the sheet if you want one: Time, Event, Reference, Name, Phone, Email, Party, Date, Seating, Note, Status.

```javascript
function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const body = JSON.parse(e.postData.contents);
  const booking = body.booking || {};
  sheet.appendRow([
    new Date(),
    body.event || "",
    booking.id || "",
    booking.name || "",
    booking.phone || "",
    booking.email || "",
    booking.party || "",
    booking.date || "",
    booking.time || "",
    booking.note || "",
    booking.status || "",
  ]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

## Vercel

Import the GitHub repository. Framework preset is Next.js, so no build command or output directory is required. Add the environment variables from the table above, then deploy.

## Rebranding

Edit `content/cafe.json`. That file holds the name, address, hours, floor, notes, and menu, including Hindi and Punjabi dish names. The site and the chat read it at startup. A missing name, a bad price, or a menu item without all three languages fails the build.

## Counter

The chat widget can be switched to English, हिन्दी, or ਪੰਜਾਬੀ. A message in Devanagari or Gurmukhi selects that language on its own. Hindi and Punjabi use Noto Sans.

## Disclaimer

This website is a conceptual demonstration project developed for portfolio and educational purposes. It does not represent an actual operating business, and any displayed services, products, pricing, or business information are illustrative only.

Third-party assets, fonts, and libraries remain subject to their respective licenses.
