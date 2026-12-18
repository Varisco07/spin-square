let ctx,
  prefs,
  step = 0;
export function unlock(p) {
  prefs = p;
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    setInterval(() => {
      if (document.hidden || !prefs.music) return;
      tone(
        [
          392, 494, 587, 740, 659, 587, 494, 440, 349, 440, 523, 659, 587, 523,
          440, 370,
        ][step++ % 16] / 2,
        0,
        0.49,
        0.032,
      );
    }, 390);
  }
  if (ctx.state === "suspended") ctx.resume();
}
function tone(hz, delay, duration, volume) {
  if (!ctx) return;
  let o = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime + delay;
  o.frequency.value = hz;
  o.type = hz < 180 ? "triangle" : "sine";
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.009);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(gain).connect(ctx.destination);
  o.start(t);
  o.stop(t + duration);
}
const sounds = {
  pull: [215, 105],
  roll: [230, 255, 270, 285, 300, 330, 380, 405],
  stop: [155, 310],
  pick: [660, 880],
  land: [440, 554, 660],
  win: [523, 659, 784],
  multi: [784, 1047],
  perfect: [523, 659, 784, 1047, 1319, 1568, 2093],
  record: [988, 1175, 1480, 1976],
  loss: [330, 247, 165],
  over: [392, 330, 262, 196, 131],
  quick: [320, 410, 510],
  preview: [720],
  speed: [392, 784],
  power: [523, 784, 1047],
  unlock: [659, 988, 1319],
  combo: [880, 1108, 1319, 1760],
  line: [660, 990],
  group: [494, 659, 988],
  tap: [550],
};
export function fx(name, ms = 0, pitch = 1) {
  if (document.hidden) return;
  if (prefs?.vibe && ms) navigator.vibrate?.(ms);
  if (prefs?.sound)
    sounds[name].forEach((hz, i) =>
      tone(
        hz * pitch,
        i * (name === "over" ? 0.16 : 0.076),
        name === "roll" ? 0.065 : 0.32,
        name === "roll" ? 0.05 : 0.13,
      ),
    );
}
export function animate(el, frames, duration, delay = 0) {
  if (!prefs?.reduce)
    el.animate(frames, { duration, delay, easing: "ease-in-out" });
}
export function burst(el, n, crystals = []) {
  if (document.hidden) return;
  if (navigator.hardwareConcurrency <= 4) n = Math.ceil(n * 0.5);
  if (prefs?.reduce) return;
  for (let i = 0; i < n; i++) {
    let star = new Image();
    star.src =
      crystals.length && i % 3
        ? crystals[i % crystals.length]
        : typeof EMBEDDED === "undefined"
          ? "a/17.webp"
          : EMBEDDED["a/17.webp"];
    star.className = "spark";
    el.append(star);
    let angle = i * 2.4,
      r = crystals.length ? 28 + (i % 9) * 4 : 17 + (i % 8) * 3;
    star.animate(
      [
        { transform: "scale(.1)" },
        { opacity: 1, offset: 0.55 },
        {
          transform:
            "translate(" +
            Math.sin(angle) * r +
            "cqw," +
            Math.cos(angle) * r +
            "cqw) rotate(150deg)",
          opacity: 0,
        },
      ],
      750 + i * 15,
    ).onfinish = () => star.remove();
  }
}
