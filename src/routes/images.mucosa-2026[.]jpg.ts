import { createFileRoute } from '@tanstack/react-router';
import photo from '@/assets/mucosa-2026.jpg.asset.json';
export const Route = createFileRoute('/images/mucosa-2026.jpg')({
  server: { handlers: { GET: () => new Response(null, { status: 302, headers: { Location: photo.url } }) } },
});
