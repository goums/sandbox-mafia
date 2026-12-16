import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { GANG_BASE, GANG_IDS, LOGO_SOURCES, VOICES } from "../src/gangs";
import { emblemSvg } from "../src/gangs/emblems";
import { emblemAtlas, emblemTexture } from "../src/gangs/emblemTexture";
import { loadLogo, logoHtml, logoInfo, logoUrl, onLogoChange, setLogoBase } from "../src/gangs/logos";
import type { VoiceMood } from "../src/gangs/voices";
import type { ProviderId } from "../src/types";

const moods: VoiceMood[] = ["ready", "working", "deploying", "sleeping", "busted", "retired", "annoyed"];
const forbidden = /rockstar|gta|grand\s*theft|vice\s*city/i;

const origins: Record<ProviderId, string[]> = {
  boat: ["boat.dev"], munito: ["munito.ai"], briq: ["briq.cloud"], instabox: ["instabox.sh"],
  luxor: ["luxor.ai"], agents37: ["www.agent37.com"], runcloud: ["run.cloud"], lizard: ["lizard.build"],
  celesto: ["ik.imagekit.io", "celesto.ai"], superserve: ["www.superserve.ai"],
  orble: ["orble.tech"], depot: ["depot.dev"], styne: ["styne.ai"], avrea: ["avrea.com"], archil: ["archil.com"],
};

test("all 15 providers have documented HTTPS logo sources on their official hosts", () => {
  const docs = readFileSync(new URL("../LOGOS.md", import.meta.url), "utf8");
  assert.ok(docs.includes("Not affiliated with any provider; logos are trademarks of their owners."));
  assert.equal(GANG_IDS.length, 15);
  assert.deepEqual(new Set(Object.keys(LOGO_SOURCES)), new Set(GANG_IDS));
  for (const id of GANG_IDS) {
    const source = LOGO_SOURCES[id];
    assert.equal(source.id, id);
    assert.ok(source.urls.length, id);
    assert.ok(["dark", "light"].includes(source.plate), id);
    assert.ok(docs.includes(`| ${GANG_BASE[id].provider} |`), id);
    assert.doesNotMatch(JSON.stringify(GANG_BASE[id]), forbidden, id);
    for (const url of source.urls) {
      const parsed = new URL(url);
      assert.equal(parsed.protocol, "https:");
      assert.ok(origins[id].includes(parsed.host), url);
      if (parsed.host === "ik.imagekit.io") assert.match(parsed.pathname, /^\/gradsflow\/celestoai\/logo\//);
      assert.ok(docs.includes(url), url);
    }
  }
});

test("every family has its own identity, primary colour and neon tint", () => {
  for (const id of GANG_IDS) {
    const gang = GANG_BASE[id];
    assert.equal(gang.id, id);
    for (const value of [gang.provider, gang.name, gang.tag, gang.motto, gang.boss, gang.member, gang.hq]) {
      assert.ok(value.trim() && !value.includes("TBD"), id);
    }
    for (const color of Object.values(gang.palette)) assert.match(color, /^#[0-9a-f]{6}$/i, id);
  }
  for (const key of ["primary", "neon"] as const) {
    assert.equal(new Set(GANG_IDS.map(id => GANG_BASE[id].palette[key].toUpperCase())).size, GANG_IDS.length, key);
  }
});

test("hosted Avrea uses a DOM-only mark; Archil also supports direct textures", () => {
  assert.equal(logoUrl("avrea"), "https://avrea.com/favicon.svg");
  assert.equal(LOGO_SOURCES.avrea.plate, "light");
  assert.equal(LOGO_SOURCES.avrea.corsOk, false);
  assert.equal(logoUrl("archil"), "https://archil.com/icon.svg");
  assert.equal(LOGO_SOURCES.archil.plate, "dark");
  assert.equal(LOGO_SOURCES.archil.corsOk, true);
});

test("only Orble is vendored, unchanged from the verified official SVG", () => {
  const dir = new URL("../public/logos/", import.meta.url);
  assert.deepEqual(GANG_IDS.filter(id => LOGO_SOURCES[id].vendored), ["orble"]);
  assert.deepEqual(readdirSync(dir), ["orble.svg"]);
  const svg = readFileSync(new URL("orble.svg", dir), "utf8");
  assert.ok(Buffer.byteLength(svg) < 20_000);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[^>]+>[\s\S]*<\/svg>\s*$/);
  assert.doesNotMatch(svg, /<script|href=|on\w+=/i);
  assert.equal(createHash("sha256").update(svg).digest("hex"), "7062321abea005bb80ea5729ca37566d594cb5d5788399857c9bdf4efd188237");
});

test("DOM logos display without CORS and carry a self-contained text fallback", () => {
  for (const id of GANG_IDS) {
    const html = logoHtml(id, 26);
    const svg = emblemSvg(id);
    assert.match(html, /^<img /);
    assert.doesNotMatch(html, /crossorigin|onerror=/i);
    assert.ok(html.includes(`alt="${GANG_BASE[id].provider}"`));
    assert.ok(html.includes(`src="${logoUrl(id)}"`));
    assert.ok(html.includes(`data-fallback="data:image/svg+xml,${encodeURIComponent(svg)}"`));
    assert.ok(svg.includes(GANG_BASE[id].palette.primary), id);
    assert.ok(svg.includes(`&#${GANG_BASE[id].provider.toUpperCase().charCodeAt(0)};`));
    assert.doesNotMatch(svg, /<script|href|url\(|<path|on\w+=/i, id);
  }
  const escaped = logoHtml("boat", 32, { alt: `A&B "name" <logo>'` });
  assert.ok(escaped.includes(`alt="A&amp;B &quot;name&quot; &lt;logo&gt;&#39;"`));
});

test("switching to the proxy refreshes an offline logo without touching the vendored URL", async () => {
  const changed: string[] = [];
  const off = onLogoChange((id) => changed.push(id));
  try {
    const first = loadLogo("boat");
    assert.equal(first, loadLogo("boat"));
    assert.equal(await first, null);
    assert.equal(logoInfo("boat").source, "fallback");
    assert.equal(logoInfo("boat").canTexture, false);
    assert.equal(logoInfo("boat").aspect, 1);
    setLogoBase("./logo/");
    assert.equal(logoUrl("boat"), "./logo/boat");
    assert.equal(logoUrl("avrea"), "./logo/avrea");
    assert.equal(logoUrl("archil"), "./logo/archil");
    assert.equal(logoUrl("orble"), "/logos/orble.svg");
    assert.notEqual(loadLogo("boat"), first);
    assert.equal(await loadLogo("boat"), null);
    assert.deepEqual(changed, ["boat", "boat"]);
  } finally {
    off();
    setLogoBase(null);
  }
  assert.equal(logoUrl("boat"), LOGO_SOURCES.boat.urls[0]);
});

test("every family has a complete voice script with short, distinct lines", () => {
  const lines = new Set<string>();
  assert.equal(new Set(GANG_IDS.map(id => VOICES[id])).size, GANG_IDS.length);
  for (const id of GANG_IDS) {
    const voice = VOICES[id];
    assert.ok(voice.pitch >= 0.1 && voice.pitch <= 2, id);
    assert.ok(voice.rate >= 0.1 && voice.rate <= 10, id);
    const family = new Set<string>();
    for (const mood of moods) {
      const pool = voice.lines[mood];
      assert.ok(pool.length >= 4 && pool.length <= 6, `${id}: ${mood}`);
      for (const text of pool) {
        assert.ok(text.trim() && text.length <= 70, `${id}: ${text}`);
        assert.doesNotMatch(text, forbidden, id);
        assert.ok(!family.has(text), `${id}: duplicate "${text}"`);
        family.add(text);
        lines.add(text);
      }
    }
  }
  assert.ok(lines.has("You talkin' to me?"));
  assert.ok(lines.has("Capisce?"));
});

test("decals cache by family and size; the atlas maps rows from the top left", () => {
  const atlas = emblemAtlas();
  assert.equal(atlas, emblemAtlas(128));
  assert.notEqual(atlas, emblemAtlas(64));
  assert.deepEqual(atlas.uv("boat"), [0, 0.75, 0.25, 1]);
  assert.deepEqual(atlas.uv("styne"), [0, 0, 0.25, 0.25]);
  assert.deepEqual(atlas.uv("avrea"), [0.25, 0, 0.5, 0.25]);
  assert.deepEqual(atlas.uv("archil"), [0.5, 0, 0.75, 0.25]);
  const tiles = GANG_IDS.map((id) => atlas.uv(id));
  assert.equal(new Set(tiles.map(String)).size, GANG_IDS.length);
  for (const [u0, v0, u1, v1] of tiles) {
    assert.ok(u0 >= 0 && v0 >= 0 && u1 <= 1 && v1 <= 1);
    assert.equal(u1 - u0, 0.25);
    assert.equal(v1 - v0, 0.25);
  }
  assert.equal(emblemTexture("boat"), emblemTexture("boat", 256));
  assert.notEqual(emblemTexture("boat"), emblemTexture("boat", 128));
  assert.notEqual(emblemTexture("boat"), emblemTexture("munito"));
});
