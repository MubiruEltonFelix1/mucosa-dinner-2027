import { createFileRoute } from '@tanstack/react-router';
import track from '@/assets/odeal-blame-u.mp3.asset.json';
export const Route = createFileRoute('/audio/odeal-blame-u.mp3')({
  server: { handlers: { GET: () => new Response(null, { status: 302, headers: { Location: track.url } }) } },
});
