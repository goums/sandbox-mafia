import { gangList, type GangVoice } from "./index";
import { emblemAtlas } from "./emblemTexture";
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
for (const gang of gangList) {
  const card = document.createElement("article");
  card.style.setProperty("--ink", gang.palette.neon);
  const options = Object.keys(gang.voice.lines).map((mood) => `<option>${mood}</option>`).join("");
  card.innerHTML = `
    <div class="identity"><h2>${gang.name}</h2><small>${gang.provider}</small></div>
    <div class="large">${gang.emblem}</div>
    <div class="samples">
      ${[24, 64].map((size) => `<figure style="--size:${size}px">${gang.emblem}<figcaption>${size}px</figcaption></figure>`).join("")}
      <small>${gang.palette.primary}</small>
    </div>
    <div class="controls">
      <select aria-label="${gang.name} mood">${options}</select>
      <button type="button" aria-label="Play ${gang.name} line">▶ Play line</button>
    </div>
    <output>${gang.motto}</output>`;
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
