// Cloudflare Pages Function: /api/posts
// Setup: bind a KV namespace named POSTS, and set an ADMIN_PASSWORD environment variable.
const KEY = 'posts';
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const read = async env => JSON.parse((await env.POSTS.get(KEY)) || '[]');
const hasAuth = req => req.headers.has('Authorization');
const authed = (req, env) => !!env.ADMIN_PASSWORD && req.headers.get('Authorization') === 'Bearer ' + env.ADMIN_PASSWORD;
const clip = (v, n) => String(v || '').slice(0, n);

export async function onRequestGet({ request, env }) {
  if (hasAuth(request) && !authed(request, env)) return json({ error: 'Wrong password' }, 401);
  const posts = await read(env);
  return json(authed(request, env) ? posts : posts.filter(p => p.published));
}

export async function onRequestPost({ request, env }) {
  if (!authed(request, env)) return json({ error: 'Wrong password' }, 401);
  const p = await request.json();
  const post = {
    id: clip(p.id, 20) || crypto.randomUUID().slice(0, 8),
    title: clip(p.title, 160), name: clip(p.name, 80), location: clip(p.location, 80),
    date: clip(p.date, 10), media: clip(p.media, 500), body: clip(p.body, 8000),
    published: !!p.published
  };
  if (!post.title) return json({ error: 'Title is required' }, 400);
  const posts = await read(env);
  const i = posts.findIndex(x => x.id === post.id);
  if (i >= 0) posts[i] = post; else posts.unshift(post);
  await env.POSTS.put(KEY, JSON.stringify(posts));
  return json(post);
}

export async function onRequestDelete({ request, env }) {
  if (!authed(request, env)) return json({ error: 'Wrong password' }, 401);
  const id = new URL(request.url).searchParams.get('id');
  const posts = (await read(env)).filter(p => p.id !== id);
  await env.POSTS.put(KEY, JSON.stringify(posts));
  return json({ ok: true });
}
