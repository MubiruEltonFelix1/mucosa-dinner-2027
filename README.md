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

The invitation is silent by default. To enable the optional music control, provide a local, rights-cleared audio file in `public/audio` and set `VITE_EVENT_AUDIO_URL=/audio/event.mp3` (adjust filename as necessary). Never commit private credentials or audio you do not have permission to distribute.

## Important: demonstration only

Reservations and redemption codes are stored in React memory. They are not persistent or shared across browsers, the guest list is sample data and the organizer panel is not authenticated. Do not use this system for real payments, attendee personal data, or live seat allocation until a secure backend and authentication are implemented.
