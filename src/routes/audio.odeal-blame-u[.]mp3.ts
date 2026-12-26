import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/audio/odeal-blame-u.mp3')({
  server: { handlers: { GET: () => new Response('This audio is not bundled.', { status: 410 }) } },
});
