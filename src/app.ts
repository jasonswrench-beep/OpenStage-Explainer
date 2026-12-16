import { at, clock, type Scene } from "./clock.js";

const el = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
const voice = el<HTMLAudioElement>("voice");
const play = el<HTMLButtonElement>("play");
const seek = el<HTMLInputElement>("seek");
const input = el<HTMLInputElement>("title");
const message = el("status");
const key = "openstage.explainer.sample01.";
const hint = "Press Space to play or pause. Use the slider to review the timing.";

function read(name: string) {
  try { return localStorage.getItem(key + name); } catch { return null; }
}
function write(name: string, value: string) {
  try { localStorage.setItem(key + name, value); }
  catch { message.textContent = "Your changes will last until you close this window."; }
}

function start(scene: Scene) {
  const curve = el<SVGPathElement>("curve");
  curve.setAttribute("d", scene.arrow.path);
  seek.max = String(scene.durationMs);
  let captions = read("captions") !== "false";
  voice.muted = read("muted") === "true";
  input.value = (read("title") || scene.title).slice(0, input.maxLength);
  function showTitle() {
    const title = input.value.trim() || scene.title;
    const node = el<SVGTextElement>("sceneTitle");
    node.textContent = title;
    node.setAttribute("font-size", "55");
    node.setAttribute("font-size", String(Math.min(55, 55 * 850 / Math.max(1, node.getComputedTextLength()))));
    document.querySelector("h1")!.textContent = title;
  }
  showTitle();
  input.oninput = () => { showTitle(); write("title", input.value); };
  input.onblur = () => { if (!input.value.trim()) input.value = scene.title; };

  const buttons = scene.steps.map(s => {
    const button = document.createElement("button");
    const time = document.createElement("span");
    time.textContent = clock(s.ms);
    button.append(time, s.label);
    button.onclick = () => jump(s.ms);
    el("steps").append(button);
    return button;
  });
  let raf = 0;
  function render(position = voice.currentTime * 1000) {
    const {ms, step, cue, line} = at(scene, position);
    seek.value = String(Math.round(ms));
    seek.setAttribute("aria-valuetext", clock(ms) + " of " + clock(scene.durationMs));
    el("now").textContent = clock(ms);
    curve.setAttribute("stroke-dashoffset", String(1 - line));
    el("point").setAttribute("opacity", String(Math.max(0, line * 8 - 7)));
    el("left").setAttribute("transform", "translate(0 " + (step === 0 ? -8 : 0) + ")");
    el("right").setAttribute("opacity", step === 0 ? "0.45" : "1");
    el("caption").hidden = !captions || cue < 0;
    el("caption").textContent = scene.captions[cue]?.text || "";
    el("example").hidden = step < 2;
    el("example").textContent = scene.example[step - 2] || "";
    buttons.forEach((b, i) => b.setAttribute("aria-current", String(i === step)));
    play.textContent = voice.ended ? "Replay" : voice.paused ? "Play" : "Pause";
    el("cc").setAttribute("aria-pressed", String(captions));
    el("mute").setAttribute("aria-pressed", String(voice.muted));
  }
  function jump(ms: number) {
    voice.currentTime = ms / 1000;
    render(ms);
  }
  function tick() {
    render();
    if (!voice.paused) raf = requestAnimationFrame(tick);
  }
  async function toggle() {
    if (!voice.paused) { voice.pause(); return; }
    if (voice.ended || voice.currentTime >= scene.durationMs / 1000) jump(0);
    try { await voice.play(); }
    catch { message.textContent = "Playback stopped. Check your audio device and press Play again."; }
  }
  voice.onplay = () => { cancelAnimationFrame(raf); tick(); };
  voice.onpause = () => { cancelAnimationFrame(raf); render(); };
  voice.onseeked = voice.onended = () => render();
  play.onclick = toggle;
  const restart = () => { voice.pause(); jump(0); };
  el("restart").onclick = restart;
  seek.oninput = () => jump(Number(seek.value));
  seek.onkeydown = e => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    jump(Math.max(0, Math.min(scene.durationMs, +seek.value + (e.key === "ArrowLeft" ? -100 : 100))));
  };
  el("cc").onclick = () => { captions = !captions; write("captions", String(captions)); render(); };
  el("mute").onclick = () => { voice.muted = !voice.muted; write("muted", String(voice.muted)); render(); };
  el("reset").onclick = () => {
    input.value = scene.title;
    captions = true;
    voice.muted = false;
    write("title", scene.title); write("muted", "false"); write("captions", "true");
    showTitle(); restart();
  };
  document.addEventListener("keydown", e => {
    if (e.code === "Space" && !e.repeat && !play.disabled &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement)) {
      e.preventDefault(); void toggle();
    }
  });
  voice.onerror = () => { play.disabled = true; message.textContent = "The sample audio could not load. Reopen the app."; };
  voice.onloadedmetadata = () => {
    if (Math.abs(voice.duration * 1000 - scene.durationMs) > 1) {
      message.textContent = "This recording does not match the sample length."; return;
    }
    message.textContent = hint;
    play.disabled = false;
    render();
  };
  voice.src = scene.audio;
  render();
}
fetch("./scene.json").then(r => r.json()).then(start).catch(() => {
  message.textContent = "The sample lesson could not load. Reopen the app.";
});
