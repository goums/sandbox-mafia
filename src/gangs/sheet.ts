import { gangList, installLogoFallback, logoHtml, logoInfo, onLogoChange, setLogoBase, type GangVoice } from "./index";
import { emblemAtlas, emblemTexture } from "./emblemTexture";
import { emblemSvg } from "./emblems";
import type { VoiceMood } from "./voices";

function preview(voice: GangVoice, text: string) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.pitch = voice.pitch;
  utterance.rate = voice.rate;
  const english = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
  const preferred = voice.prefer?.map((name) => english.find((v) => v.name.toLowerCase().includes(name.toLowerCase()))).find(Boolean);
  utterance.voice = preferred ?? english[0] ?? null;
  speechSynthesis.speak(utterance);
}

const gallery = document.querySelector("main")!;
document.getElementById("provider-count")!.textContent = String(gangList.length);
installLogoFallback();
if (new URLSearchParams(location.search).has("proxy")) setLogoBase("./logo");
for (const gang of gangList) {
  const card = document.createElement("article");
  card.style.setProperty("--ink", gang.palette.neon);
  const options = Object.keys(gang.voice.lines).map((mood) => `<option>${mood}</option>`).join("");
  card.innerHTML = `
    <div class="identity"><h2>${gang.provider}</h2><small>Loading</small></div>
    <div class="samples">
      <figure>${logoHtml(gang.id, 80)}<figcaption>DOM</figcaption></figure>
      <figure class="texture"><figcaption>Texture</figcaption></figure>
      <figure>${emblemSvg(gang.id)}<figcaption>Fallback</figcaption></figure>
    </div>
    <div class="controls">
      <select aria-label="${gang.provider} mood">${options}</select>
      <button type="button" aria-label="Play ${gang.provider} line">▶ Play line</button>
    </div>
    <output>${gang.motto}</output>`;
  card.querySelector(".texture")!.prepend(emblemTexture(gang.id).image);
  const status = card.querySelector("small")!;
  onLogoChange((id) => {
    if (gang.id === id) status.textContent = `Texture: ${logoInfo(id).source}`;
  });
  const mood = card.querySelector("select")!;
  const output = card.querySelector("output")!;
  card.querySelector("button")!.onclick = () => {
    const pool = gang.voice.lines[mood.value as VoiceMood];
    const text = pool[Math.floor(Math.random() * pool.length)];
    output.textContent = `“${text}”`;
    preview(gang.voice, text);
  };
  gallery.append(card);
}

const proof = document.createElement("aside");
proof.innerHTML = `<div><h2>Decal atlas</h2><small>4 × 4 / 128 px per tile</small></div>`;
proof.append(emblemAtlas().texture.image);
gallery.append(proof);
