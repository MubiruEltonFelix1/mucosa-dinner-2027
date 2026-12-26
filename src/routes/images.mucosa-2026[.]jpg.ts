import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/images/mucosa-2026.jpg')({
  server: { handlers: { GET: () => new Response(null, { status: 302, headers: { Location: '/media/mucosa-2026.jpg' } }) } },
});
