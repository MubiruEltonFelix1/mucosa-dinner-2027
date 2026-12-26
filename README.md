# MUCOSA Dinner 2027

Independent event invitation and seat-reservation **demo** for Mbarara University Computing Students' Association.

## Local development

Use Node.js 22 and npm.

```sh
npm install
npm run dev
npm test
npm run build
```

## Deploy to Vercel

Import this repository in Vercel and select the branch containing these changes.
The framework is TanStack Start, using the standard Nitro Vite integration.
Use the default build command (`npm run build`) and framework output settings.
The original event photographs are bundled in `public/media` and do not require a remote asset service.

The supplied event track is bundled at `src/audio/event.mp3`. Opening the envelope starts playback and displays a pause control. To replace it, use an authorized MP3 at that path and rebuild, or set `VITE_EVENT_AUDIO_URL` to a public audio path and rebuild. Never commit private credentials or audio you do not have permission to distribute.

## Important: demonstration only

Reservations and redemption codes are stored in React memory. They are not persistent or shared across browsers, the guest list is sample data and the organizer panel is not authenticated. Do not use this system for real payments, attendee personal data, or live seat allocation until a secure backend and authentication are implemented.

## Event settings

The displayed event date is 10 April 2027. The countdown targets midnight in Uganda (UTC+03:00) on that date while the ceremony start time is unconfirmed. Venue and dress code are marked to be confirmed in `src/components/EventDetails.tsx`.

Set `VITE_TICKET_WHATSAPP_NUMBER` to the confirmed international WhatsApp number (country code and digits, no leading plus needed) in Vercel's environment variables and rebuild. Until it is configured, Get a Ticket opens a clearly labelled message preview and sends nothing.

## Seating experience

The hall shows all ten tables with occupancy indicators. Select a table to open the detailed seat picker (a bottom sheet on phones). Guests can verify a ticket before or after exploring a table. Single and VIP tickets select one eligible seat. Couple tickets recommend adjacent pairs and permit separate seats with a clear status. Full-table tickets select eight seats at a completely available guest table, using a group name with optional individual names. These choices still use the local demo reservation rules; no persistent booking or later guest-name editing is available yet.

### Live booking integration (opt-in)
Set `VITE_DINNER_API_URL` to the HTTPS attendance system's `/api/dinner-public` endpoint and rebuild **only after** the server's exact-origin allowlist and email verification have been tested. In live mode the booking reference and payer-email OTP replace the demo codes. Seats are refreshed every ten seconds; a complete selection is held for five minutes and confirmed only by the database. The demo organizer is hidden in live mode. A reservation confirmation is not an admission QR pass; users must present their staff-issued QR and identity at the door. Never put service-role credentials or OTP secrets in VITE variables.

The live booking form accepts the new 8-character booking ID (e.g. AB3D-7K9M, dash and case optional), or an existing full UUID reference. Both still require the payer email OTP. A short ID is not an admission credential. Live mode remains controlled by the configured backend URL.

The booking form also accepts the pile code printed at the top of the ticket (for example `AB2-URFS-1`). The previous short identifier and full UUID work unchanged.
