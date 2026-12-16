import type { ProviderId } from "../types";
import { GANG_BASE } from "./defs";
import { emblemSvg } from "./emblems";
import { LOGO_SOURCES } from "./logoSources";

type Logo = HTMLImageElement | null;
type Listener = (id: ProviderId, image: Logo) => void;
interface Entry { request: Promise<Logo>; image?: Logo }

const cache = new Map<ProviderId, Entry>();
const listeners = new Set<Listener>();
let proxy: string | null = null;

/** Switch between provider URLs and the local, same-origin logo endpoint. */
export function setLogoBase(base: string | null) {
  const next = base?.replace(/\/+$/, "") ?? null;
  if (next === proxy) return;
  proxy = next;
  for (const id of [...cache.keys()]) {
    if (LOGO_SOURCES[id].vendored) continue;
    cache.delete(id);
    void loadLogo(id);
  }
  if (typeof document === "undefined") return;
  for (const img of document.querySelectorAll<HTMLImageElement>("img[data-logo-id]")) {
    const id = img.dataset.logoId as ProviderId;
    if (!Object.hasOwn(LOGO_SOURCES, id) || LOGO_SOURCES[id].vendored) continue;
    img.dataset.fallback = fallbackUrl(id);
    img.style.padding = `${parseFloat(img.style.width) * .09}px`;
    img.style.background = logoPlate(id);
    img.src = logoUrl(id);
  }
}

/** URL to display in a normal image element; the local proxy handles its own retries. */
export function logoUrl(id: ProviderId): string {
  const source = LOGO_SOURCES[id];
  if (source.vendored) return `${import.meta.env?.BASE_URL ?? "/"}logos/${id}.svg`;
  return proxy === null ? source.urls[0] : `${proxy}/${id}`;
}

function candidates(id: ProviderId) {
  return proxy === null && !LOGO_SOURCES[id].vendored ? LOGO_SOURCES[id].urls : [logoUrl(id)];
}

async function decode(id: ProviderId): Promise<Logo> {
  if (typeof Image === "undefined") return null;
  const { vendored, corsOk } = LOGO_SOURCES[id];
  if (proxy === null && !vendored && !corsOk) return null;
  for (const url of candidates(id)) {
    try {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.referrerPolicy = "no-referrer";
      image.style.colorScheme = LOGO_SOURCES[id].plate;
      image.src = url;
      await image.decode();
      if (image.naturalWidth && image.naturalHeight) return image;
    } catch {
      // Never retry without CORS: a tainted tile would invalidate the entire atlas.
    }
  }
  return null;
}

/** Load only images safe for WebGL. Concurrent requests share one decode per provider. */
export function loadLogo(id: ProviderId): Promise<Logo> {
  const hit = cache.get(id);
  if (hit) return hit.request;
  const entry: Entry = {
    request: decode(id).then((image) => {
      if (cache.get(id) !== entry) return null;
      entry.image = image;
      for (const listener of listeners) listener(id, image);
      return image;
    }),
  };
  cache.set(id, entry);
  return entry.request;
}

/** Native aspect and availability for canvas signs; ordinary DOM images do not require CORS. */
export function logoInfo(id: ProviderId) {
  const image = cache.get(id)?.image;
  const { vendored, plate } = LOGO_SOURCES[id];
  const source = image === null ? "fallback" : vendored ? "vendored" : proxy === null ? "direct" : "proxy";
  return {
    aspect: image ? image.naturalWidth / image.naturalHeight : 1,
    plate, ready: !!image, source, canTexture: !!image,
  } as const;
}

/** Called with the decoded image, or null when every candidate failed. */
export function onLogoChange(cb: Listener): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Neutral background for the unchanged mark in the DOM and WebGL. */
export function logoPlate(id: ProviderId) {
  return LOGO_SOURCES[id].plate === "light" ? "#FAFAFA" : "#141414";
}

function escape(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("'", "&#39;");
}

function fallbackUrl(id: ProviderId) {
  return `data:image/svg+xml,${encodeURIComponent(emblemSvg(id))}`;
}

/** The DOM can display the original image even when it is not readable by WebGL. */
export function logoHtml(id: ProviderId, px: number, opts: { alt?: string; className?: string } = {}): string {
  const size = Math.max(1, Math.round(px));
  const style = `display:block;box-sizing:border-box;object-fit:contain;width:${size}px;height:${size}px;padding:${size * .09}px;border-radius:18%;background:${logoPlate(id)};color-scheme:${LOGO_SOURCES[id].plate}`;
  return `<img class="${escape(opts.className ?? "provider-logo")}" alt="${escape(opts.alt ?? GANG_BASE[id].provider)}" style="${style}" referrerpolicy="no-referrer" data-logo-id="${id}" data-fallback="${fallbackUrl(id)}" src="${escape(logoUrl(id))}">`;
}

function retry(event: Event) {
  const img = event.target;
  if (!(img instanceof HTMLImageElement) || !img.dataset.fallback) return;
  const id = img.dataset.logoId as ProviderId | undefined;
  if (id && Object.hasOwn(LOGO_SOURCES, id)) {
    const urls = candidates(id);
    const next = urls[urls.indexOf(img.getAttribute("src") ?? "") + 1];
    if (next) { img.src = next; return; }
  }
  const fallback = img.dataset.fallback;
  delete img.dataset.fallback;
  img.style.padding = "0";
  img.style.background = "transparent";
  img.src = fallback;
}

/** Install before inserting logoHtml. Repeated installation on the same root is harmless. */
export function installLogoFallback(root: Document | HTMLElement = document) {
  root.addEventListener("error", retry, true);
}
