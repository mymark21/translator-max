export function middleware() {
  return new Response("Site under maintenance", { status: 503 })
} 