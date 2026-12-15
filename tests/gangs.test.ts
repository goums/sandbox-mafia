import { strict as assert } from "node:assert";
import { test } from "node:test";
import { GANG_BASE, GANG_IDS, VOICES, emblemSvg } from "../src/gangs";
import { emblemAtlas, emblemTexture } from "../src/gangs/emblemTexture";
import type { VoiceMood } from "../src/gangs/voices";

const moods: VoiceMood[] = ["ready", "working", "deploying", "sleeping", "busted", "retired", "annoyed"];
const forbidden = /rockstar|gta|grand\s*theft|vice\s*city/i;

test("all 13 families have distinct, compact, self-contained SVG crests", () => {
  assert.equal(GANG_IDS.length, 13);
  const crests = new Set<string>();
  for (const id of GANG_IDS) {
    const svg = emblemSvg(id);
    assert.ok(Buffer.byteLength(svg) < 2500, id);
    assert.ok(svg.includes(GANG_BASE[id].palette.primary), id);
    assert.doesNotMatch(JSON.stringify(GANG_BASE[id]), forbidden, id);
    assert.doesNotMatch(svg, /<script|href|url\(|<text|on\w+=/i, id);
    assert.doesNotMatch(svg, forbidden, id);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 64 64"[^>]*>.+<\/svg>$/, id);
    const stack: string[] = [];
    for (const tag of svg.match(/<[^>]*>/g)!) {
      const match = /^<(\/?)(svg|path|circle|g)((?: [\w-]+="[^"<>&]*")*)(\/?)>$/.exec(tag);
      assert.ok(match, `${id}: invalid SVG element ${tag}`);
      const [, closing, name, attrs, empty] = match;
      const keys = attrs.match(/ [\w-]+=/g) ?? [];
      assert.equal(new Set(keys).size, keys.length, `${id}: duplicate attribute`);
      if (closing) assert.equal(stack.pop(), name, id);
      else if (!empty) stack.push(name);
    }
    assert.deepEqual(stack, [], id);
    assert.equal(svg.replace(/<[^>]*>/g, ""), "", id);
    crests.add(svg.replace(/#[\da-f]{6}/gi, "#"));
  }
  assert.equal(crests.size, GANG_IDS.length);
});

test("every family has a complete voice script with short, distinct lines", () => {
  const lines = new Set<string>();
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
