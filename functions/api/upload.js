
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });

const authed = (request, env) =>
  !!env.ADMIN_PASSWORD &&
  request.headers.get("Authorization") === "Bearer " + env.ADMIN_PASSWORD;

const MAX_SIZE = 8 * 1024 * 1024;

const TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif"
};

export async function onRequestPost({ request, env }) {
  if (!authed(request, env)) {
    return json({ error: "Wrong password" }, 401);
  }

  if (!env.PHOTOS_BUCKET) {
    return json({ error: "Photo storage is not connected" }, 500);
  }

  try {
    const form = await request.formData();
    const file = form.get("file");

    if (!file || typeof file.stream !== "function") {
      return json({ error: "Please choose a photo" }, 400);
    }

    if (!TYPES[file.type]) {
      return json({ error: "Use JPG, PNG, WEBP or GIF images" }, 400);
    }

    if (file.size > MAX_SIZE) {
      return json({ error: "Photo must be 8 MB or smaller" }, 400);
    }

    const key = `interviews/${crypto.randomUUID()}.${TYPES[file.type]}`;

    await env.PHOTOS_BUCKET.put(key, file.stream(), {
      httpMetadata: {
        contentType: file.type,
        cacheControl: "public, max-age=31536000, immutable"
      }
    });

    return json({
      url: `https://media.whereareyougoing.family/${key}`
    });
  } catch (error) {
    return json({ error: "Photo upload failed" }, 500);
  }
}
