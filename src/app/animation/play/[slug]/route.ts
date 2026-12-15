import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import config from "@/config.json";

export const dynamic = "force-dynamic";

function getAssetBinding() {
  try {
    return getCloudflareContext().env.ASSETS;
  } catch {
    // Plain Next.js development and builds don't run in a Worker.
    return undefined;
  }
}

function byteRange(header: string, length: number) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const [, first, last] = match;
  const start = first ? Number(first) : Math.max(0, length - Number(last));
  const end = first && last ? Math.min(length - 1, Number(last)) : length - 1;
  return start <= end ? { start, end } : null;
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!config.animation.films.some(film => film.slug === slug)) {
    return new Response(null, { status: 404 });
  }

  const path = `/animation/${slug}.mp4`;
  const assets = getAssetBinding();
  const asset = assets
    ? await assets.fetch(`https://assets.internal${path}`)
    : await readFile(join(process.cwd(), "public", path)).then(bytes => new Response(Uint8Array.from(bytes)), () => new Response(null, { status: 404 }));
  if (!asset.ok) return new Response(null, { status: asset.status });

  const headers = new Headers({ "Content-Type": "video/mp4", "Accept-Ranges": "bytes" });
  const range = request.headers.get("range");
  if (!range) {
    const length = asset.headers.get("content-length");
    if (length) headers.set("Content-Length", length);
    return new Response(asset.body, { headers });
  }

  // Workers Static Assets doesn't guarantee a 206 for Range requests. Safari
  // probes the first bytes before playing and also needs byte ranges to seek.
  const bytes = await asset.arrayBuffer();
  const selection = byteRange(range, bytes.byteLength);
  if (!selection) {
    headers.set("Content-Range", `bytes */${bytes.byteLength}`);
    return new Response(null, { status: 416, headers });
  }
  const { start, end } = selection;
  headers.set("Content-Range", `bytes ${start}-${end}/${bytes.byteLength}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(bytes.slice(start, end + 1), { status: 206, headers });
}
