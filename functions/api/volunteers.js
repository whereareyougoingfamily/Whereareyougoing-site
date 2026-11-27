// Cloudflare Pages Function: /api/volunteers (uses the same POSTS KV binding and ADMIN_PASSWORD)
const KEY = 'volunteers';
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const read = async env => JSON.parse((await env.POSTS.get(KEY)) || '[]');
const authed = (req, env) => !!env.ADMIN_PASSWORD && req.headers.get('Authorization') === 'Bearer ' + env.ADMIN_PASSWORD;
const clip = (v, n) => String(v || '').trim().slice(0, n);

export async function onRequestGet({ request, env }) {
  if (!authed(request, env)) return json({ error: 'Wrong password' }, 401);
  return json(await read(env));
}

export async function onRequestPost({ request, env }) {
  const p = await request.json();
  const v = {
    id: crypto.randomUUID().slice(0, 8), date: new Date().toISOString().slice(0, 10),
    name: clip(p.name, 80), email: clip(p.email, 120), phone: clip(p.phone, 30),
    role: clip(p.role, 80), availability: clip(p.availability, 80), message: clip(p.message, 1500)
  };
  if (!v.name || (!v.email && !v.phone)) return json({ error: 'Name and an email or phone are required' }, 400);
  const list = await read(env);
  list.unshift(v);
  await env.POSTS.put(KEY, JSON.stringify(list.slice(0, 500)));
  return json({ ok: true });
}

export async function onRequestDelete({ request, env }) {
  if (!authed(request, env)) return json({ error: 'Wrong password' }, 401);
  const id = new URL(request.url).searchParams.get('id');
  await env.POSTS.put(KEY, JSON.stringify((await read(env)).filter(v => v.id !== id)));
  return json({ ok: true });
}
