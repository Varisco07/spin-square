import { today, openDaily, finishDaily } from "./daily.mjs";
import { makeCard } from "./card.mjs";
import { rollColumns } from "./reels.mjs";
import {
  config,
  evaluate,
  start,
  spin,
  stop,
  pick,
  settle,
  next,
} from "./engine.mjs";
import { load, save, fresh } from "./storage.mjs";
import { unlock, fx, animate, burst } from "./feedback.mjs";
import { translate } from "./locale.mjs";
const $ = (q) => document.querySelector(q),
  all = (q) => [...document.querySelectorAll(q)],
  root = $("main");
let db = load(),
  g = db.g,
  paused = false,
  busy = false;
const t = (k) => translate(k, db.p.lang),
  num = (n) => n.toLocaleString(db.p.lang ? "en-US" : "it-IT");
const asset = (i) => "a/" + i + ".webp";
const img = (i, c = "") =>
  '<img alt="" class="' + c + '" src="' + asset(i) + '">';
const button = (id, key = id, c = "cta blue") =>
  '<button id="' + id + '" class="' + c + '">' + t(key) + "</button>";
const icon = (id, i) =>
  '<button aria-label="' + t(id) + '" id="' + id + '">' + img(i) + "</button>";
const item = (k, v) =>
  '<div class="item">' + t(k) + "<b>" + num(v) + "</b></div>";
function render(content, c = "panel") {
  if (releaseCard) {
    releaseCard();
    releaseCard = null;
  }
  document.documentElement.lang = db.p.lang ? "en" : "it";
  document.body.classList.toggle("reduce", !!db.p.reduce);
  document.body.classList.toggle("left", !!db.p.left);
  root.innerHTML = '<section class="' + c + '">' + content + "</section>";
}
function bind(actions) {
  for (let [id, fn] of Object.entries(actions)) {
    let el = $("#" + id);
    if (el)
      el.onclick = () => {
        unlock(db.p);
        fx("tap");
        fn();
      };
  }
}
function panel(title, body, actions) {
  render("<h1>" + t(title) + "</h1>" + body + button("back"));
  bind({ back: paused ? pause : home, ...actions });
}
const activeStats = () => (g?.date ? db.daily.s : db.s);
const squareLabel = () =>
  g.date
    ? t("Sfida|Daily") + " · " + g.n + " / " + g.limit
    : t("square") + " " + g.n;
const dateLabel = (date) =>
  new Date(date + "T00:00:00Z").toLocaleDateString(
    db.p.lang ? "en-GB" : "it-IT",
    { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" },
  );
function dailyMenu() {
  const date = today(),
    run = db.daily.g,
    current = run?.date === date;
  const closed = run?.phase === "over";
  const pending = run && !closed && !current;
  const history = db.daily.history
    .map((entry) => item(dateLabel(entry.date), entry.score))
    .join("");
  panel(
    "daily",
    "<b>" +
      dateLabel(date) +
      '</b><p class="dailyRules">' +
      t("dailyRules") +
      "</p>" +
      item("dailyRecord", db.daily.s.record) +
      (current && !closed ? item("score", run.score) : "") +
      button(
        "challenge",
        current ? (closed ? "Risultato|Result" : "resume") : "play",
        "cta",
      ) +
      (pending
        ? button(
            "previous",
            t("Riprendi|Resume") + " " + dateLabel(run.date),
            "small",
          )
        : "") +
      (history
        ? "<details><summary>" +
          t("Ultime sfide|Recent challenges") +
          "</summary>" +
          history +
          "</details>"
        : ""),
    {
      challenge: () => {
        if (today() !== date) return dailyMenu();
        const launch = () => {
          const candidate = openDaily(db.daily, date);
          if (!candidate)
            return panel(
              "daily",
              t(
                "Controlla la data del dispositivo.|Check the date on your device.",
              ),
              { back: home },
            );
          g = candidate;
          save(db);
          if (g.phase === "over") over(false);
          else game();
        };
        if (pending)
          panel(
            "daily",
            t(
              "Lasciare la sfida precedente e iniziare quella di oggi?|Leave the previous challenge and start today's?",
            ) + button("yes", "play", "cta"),
            { back: dailyMenu, yes: launch },
          );
        else launch();
      },
      previous: () => {
        g = run;
        game();
      },
    },
  );
}
let releaseCard;
async function scoreCard() {
  const daily = !!g.date;
  const title = daily
    ? t("daily") + " · " + dateLabel(g.date)
    : t("Classica|Classic");
  const summary = t("wins") + "  " + g.wins + " / " + g.n;
  const rounds = daily
    ? Array.from({ length: g.limit }, (_, i) => g.rounds[i] ?? null)
    : null;
  const caption = daily
    ? t("Stessi rulli. Tocca a te!|Same reels. Your turn!")
    : t("Batti il mio punteggio!|Beat my score!");
  panel(
    "share",
    '<div id="preview" aria-live="polite">' +
      t("Preparo la scheda…|Preparing card…") +
      "</div>",
    { back: () => over(false) },
  );
  const preview = $("#preview");
  try {
    const score = num(g.score);
    const file = await makeCard({
      asset,
      score,
      mode: title,
      rounds,
      summary,
      caption,
      language: db.p.lang ? "en" : "it",
    });
    if (!preview.isConnected) return;
    const url = URL.createObjectURL(file);
    releaseCard = () => URL.revokeObjectURL(url);
    const image = new Image();
    image.src = url;
    image.alt =
      title +
      " · " +
      score +
      " · " +
      summary +
      (rounds ? " · " + rounds.filter((v) => v != null).join(", ") : "");
    const download = document.createElement("a");
    download.href = url;
    download.download = file.name;
    download.textContent = t("download");
    download.className = "small";
    preview.replaceChildren(image, download);
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      const share = document.createElement("button");
      share.textContent = t("share");
      share.className = "small";
      share.onclick = async () => {
        try {
          await navigator.share({
            files: [file],
            title: "Spin Square",
            text:
              title +
              " · " +
              score +
              " · https://varisco07.github.io/spin-square/",
          });
        } catch (error) {
          if (error.name !== "AbortError") share.remove();
        }
      };
      preview.insertBefore(share, download);
    }
  } catch {
    if (preview.isConnected)
      preview.textContent =
        title +
        " · " +
        num(g.score) +
        " · " +
        summary +
        (rounds ? " · " + rounds.filter((v) => v != null).join(", ") : "");
  }
}

function home() {
  g = db.g;
  paused = false;
  if (g?.phase === "over") {
    g = db.g = null;
    save(db);
  }
  let resume = !!g;
  render(
    img("logo", "logo") +
      '<div class="badge">' +
      img(6) +
      "<div><small>" +
      t("record").toUpperCase() +
      "</small>" +
      num(db.s.record) +
      "</div></div>" +
      (resume ? button("resume", "resume", "cta") : "") +
      button("play", "play", resume ? "cta blue" : "cta") +
      button("daily", "daily", "small dailyLink") +
      "<nav>" +
      icon("stats", 8) +
      icon("settings", 7) +
      "</nav>",
    "home",
  );
  bind({
    daily: dailyMenu,
    resume: game,
    play: () =>
      resume
        ? panel(
            "Nuova partita?|New game?",
            t("Sostituire la partita salvata?|Replace the saved game?") +
              button("yes", "play", "cta"),
            { yes: newGame },
          )
        : newGame(),
    settings,
    stats: () =>
      panel(
        "stats",
        Object.keys(db.s)
          .map((k) => item(k, db.s[k]))
          .join(""),
      ),
  });
}
function settings() {
  let actions = {},
    body = "";
  for (let k of ["music", "sound", "vibe", "reduce", "left", "lang"]) {
    body +=
      '<button class="item" id="' +
      k +
      (k === "lang" ? '">' : '" aria-pressed="' + Boolean(db.p[k]) + '">') +
      (k === "lang" ? t("Lingua|Language") : t(k)) +
      "<b>" +
      (k === "lang" ? t("Italiano|English") : db.p[k] ? "ON" : "OFF") +
      "</b></button>";
    actions[k] = () => {
      db.p[k] = Number(!db.p[k]);
      save(db);
      settings();
      $("#" + k).focus({ preventScroll: true });
    };
  }
  panel(
    "settings",
    body +
      button("rules") +
      button("tutorial", "Tutorial", "small") +
      button("reset", "reset", "small") +
      '<div id="offlineInfo" role="status"></div>',
    {
      ...actions,
      rules,
      tutorial: () => {
        db.tutorial = true;
        save(db);
        g ? game() : newGame();
      },
      reset: () =>
        panel(
          "reset",
          t(
            "Eliminare per sempre partite, record e preferenze?|Permanently erase games, records and preferences?",
          ) + button("yes", "reset"),
          {
            back: settings,
            yes: () => {
              db = fresh();
              unlock(db.p);
              g = null;
              save(db);
              home();
            },
          },
        ),
    },
  );
  offlineInfo();
}
function rules() {
  panel(
    "rules",
    ["guide", "points", "combo"].map((k) => "<p>" + t(k) + "</p>").join("") +
      button("example", "Vedi esempio|View example", "small"),
    {
      back: settings,
      example: () =>
        reviewSquare({ cells: [0, 1, 0, 1, 1, 1, 2, 1, 3] }, rules),
    },
  );
}
function offlineInfo() {
  const label = $("#offlineInfo");
  if (label)
    label.textContent = t(
      !document.querySelector('link[rel="manifest"]') ||
        document.documentElement.dataset.offline === "ready"
        ? "Offline disponibile|Ready offline"
        : "Offline non confermato|Offline access unconfirmed",
    );
}
window.addEventListener("offline-ready", offlineInfo);
function newGame() {
  g = db.g = start(crypto.getRandomValues(new Uint32Array(1))[0], db.s);
  save(db);
  game();
}
function pause() {
  paused = true;
  render(
    "<h1>" +
      t(g.date ? "daily" : "pause") +
      "</h1>" +
      item("score", g.score) +
      item("record", activeStats().record) +
      button("resume", "resume", "cta") +
      (g.lastSquare
        ? button("review", "Ultimo quadrato|Last square", "small")
        : "") +
      button("settings") +
      button("menu"),
  );
  bind({
    resume: game,
    settings,
    menu: home,
    review: () => reviewSquare(g.lastSquare, pause),
  });
}
function over(sound = true) {
  busy = false;
  if (sound) fx("over", 100);
  render(
    "<h1>" +
      (g.date
        ? t(g.n === g.limit && g.lives ? "complete" : "done")
        : "Game Over") +
      "</h1>" +
      (g.date ? "<small>" + dateLabel(g.date) + "</small>" : "") +
      (g.score > g.initial ? "<b>" + t("new") + "</b>" : "") +
      item("score", g.score) +
      item("record", activeStats().record) +
      item("total", g.n) +
      ["wins", "best", "max"].map((k) => item(k, g[k])).join("") +
      (g.bestSquare
        ? button("review", "Miglior quadrato|Best square", "small")
        : "") +
      button("share", "share", "small") +
      (g.date
        ? button("menu", "menu", "cta blue")
        : button("again", "again", "cta") + button("menu")),
  );
  bind({
    share: scoreCard,
    again: newGame,
    menu: home,
    review: () => reviewSquare(g.bestSquare, () => over(false)),
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pop = [{ scale: ".78" }, { scale: "1.14" }, { scale: "1" }];
const range = (n) => Array.from({ length: n }, (_, i) => i);
const symbols = [
  "Cuore|Heart",
  "Stella|Star",
  "Sfera|Sphere",
  "Triangolo|Triangle",
  "Quadrato|Square",
  "Diamante|Diamond",
];
const cell = (v, c = "") =>
  '<div class="cell ' +
  c +
  '">' +
  (v == null ? "" : img(v).replace('alt=""', 'alt="' + t(symbols[v]) + '"')) +
  "</div>";
const count = () => g.rows.filter(Boolean).length;
const dest = () => config.order[count()];
function lock(value) {
  busy = value;
  $("#pause").disabled = value;
  if ($("#skip")) $("#skip").disabled = value;
}
function hint(k) {
  $(".hint").textContent = t(k);
}
function hearts() {
  if (g.lives > config.lives) return img(0) + " × " + g.lives;
  return range(config.lives)
    .map((i) => img(0, i >= g.lives ? "dead" : ""))
    .join("");
}
function game() {
  paused = false;
  if (g.phase === "over") return over();
  render(
    "<header><div><small>" +
      t("score") +
      '</small><span id="score">' +
      num(g.phase === "result" ? g.score - g.result.points : g.score) +
      '</span></div><div id="record"><small>' +
      t("record") +
      "</small>" +
      num(activeStats().record) +
      '</div><div id="lives">' +
      hearts() +
      "</div>" +
      icon("pause", 14) +
      '</header><div class="tag">' +
      squareLabel() +
      '</div><div class="board"><div class="grid"></div></div><div class="hint" aria-live="polite"></div><div class="machine"><div class="grid"></div><button class="lever" aria-label="' +
      t("pull") +
      '">' +
      img(13) +
      img(12, "stick") +
      "</button></div>" +
      (db.tutorial
        ? '<div class="tutorial"><span></span>' +
          button("skip", "skip", "small") +
          "</div>"
        : ""),
    "play",
  );
  bind({
    pause,
    skip: () => {
      db.tutorial = false;
      save(db);
      $(".tutorial").remove();
    },
  });
  let lever = $(".lever"),
    y;
  lever.onpointerdown = (e) => {
    if (busy || !e.isPrimary || g.phase !== "ready") return;
    unlock(db.p);
    y = e.clientY;
    lever.setPointerCapture(e.pointerId);
  };
  lever.onpointermove = (e) => {
    if (y != null && e.isPrimary && e.clientY - y > 22) {
      y = null;
      roll();
    }
  };
  lever.onpointerup = (e) => {
    if (e.isPrimary && y != null) {
      y = null;
      roll();
    }
  };
  lever.onpointercancel = () => (y = null);
  lever.onclick = (e) => {
    if (!e.detail) {
      unlock(db.p);
      roll();
    }
  };
  refresh();
  if (g.phase === "full" || g.phase === "result") resolveSquare();
}
function refresh() {
  if (g.phase === "rolling") {
    stop(g);
    save(db);
  }
  lock(false);
  let ready = g.phase === "ready";
  $(".lever").classList.toggle("live", ready);
  $(".lever").disabled = !ready;
  $(".board .grid").innerHTML = range(9)
    .map((i) =>
      cell(
        g.rows[Math.floor(i / 3)]?.[i % 3],
        Math.floor(i / 3) === dest() ? "target" : "",
      ),
    )
    .join("");
  let matrix = g.reels || [1, 2, 0, 3, 0, 1, 2, 1, 3];
  $(".machine .grid").innerHTML = range(3)
    .map(
      (i) =>
        '<div class="col">' +
        range(3)
          .map((j) => cell(matrix[3 * j + i]))
          .join("") +
        "</div>",
    )
    .join("");
  hint(ready ? "pull" : "choose");
  if ($(".tutorial"))
    $(".tutorial span").innerHTML =
      (!count()
        ? '<span class="example">' + img(1).repeat(3) + "</span> "
        : "") +
      t(
        [
          "3 in linea o 5 uguali|3 in line or 5 alike",
          "Completa il quadrato|Fill the square",
          "Senza combinazioni perdi una vita|No match costs a life",
        ][Math.min(2, count())],
      );
  if (!ready && g.phase === "choose")
    range(3).forEach((i) => {
      let b = document.createElement("button");
      b.className = "row";
      b.style.top = (i * 100) / 3 + "%";
      b.ariaLabel =
        t("Riga|Row") +
        " " +
        (i + 1) +
        " " +
        matrix
          .slice(i * 3, i * 3 + 3)
          .map((x) => t(symbols[x]))
          .join(", ");
      b.onclick = () => select(i);
      $(".machine .grid").append(b);
    });
}
async function roll() {
  if (busy || !spin(g)) return;
  lock(true);
  save(db);
  hint("wait");
  fx("pull", 24);
  $(".lever").classList.remove("live");
  animate(
    $(".stick"),
    [0, -116, 15, -5, 0].map((a) => ({ transform: "rotateX(" + a + "deg)" })),
    560,
  );
  await wait(db.p.reduce ? 40 : 135);
  fx("roll");
  await rollColumns(all(".col"), g.reels, db.p.reduce, cell);
  refresh();
}
async function select(i) {
  let d = dest();
  if (busy || !pick(g, i)) return;
  lock(true);
  save(db);
  fx("pick", 14);
  all(".row")[i].classList.add("chosen");
  let targets = all(".board .cell").slice(d * 3, d * 3 + 3);
  let ghosts = db.p.reduce
    ? []
    : all(".col").map((col, j) => {
        let src = col.children[i].firstChild,
          from = src.getBoundingClientRect(),
          to = targets[j].getBoundingClientRect(),
          ghost = src.cloneNode();
        Object.assign(ghost.style, {
          position: "fixed",
          left: from.x + "px",
          top: from.y + "px",
          width: from.width + "px",
          height: from.height + "px",
          zIndex: 8,
        });
        document.body.append(ghost);
        animate(
          ghost,
          [
            { transform: "translate(0)" },
            {
              transform:
                "translate(" +
                (to.x + to.width / 2 - from.x - from.width / 2) +
                "px," +
                (to.y + to.height / 2 - from.y - from.height / 2) +
                "px)",
            },
          ],
          310,
          j * 29,
        );
        return ghost;
      });
  await wait(db.p.reduce ? 65 : 366);
  ghosts.forEach((el) => el.remove());
  fx("land", 12);
  refresh();
  all(".board .cell")
    .slice(d * 3, d * 3 + 3)
    .forEach((el) => animate(el, pop, 230));
  if (g.phase === "full") resolveSquare();
}
function drawMatch(ids) {
  const line = document.createElement("div");
  if (ids.length === 3) {
    const [a, , b] = ids,
      dx = (b % 3) - (a % 3),
      dy = Math.floor(b / 3) - Math.floor(a / 3);
    line.className = "line";
    Object.assign(line.style, {
      left: (((a % 3) + 0.5) * 100) / 3 + "%",
      top: ((Math.floor(a / 3) + 0.5) * 100) / 3 + "%",
      width: (Math.hypot(dx, dy) * 100) / 3 + "%",
      transform: "rotate(" + Math.atan2(dy, dx) + "rad)",
    });
    $(".board .grid").append(line);
  }
  return line;
}
function matchLabel(ids, r) {
  if (ids.length > 3)
    return (
      t("Gruppo di|Group of") +
      " " +
      ids.length +
      "  +" +
      (r.base - config.triple * r.matches.length)
    );
  const direction =
    { 1: "Riga|Row", 3: "Colonna|Column" }[ids[1] - ids[0]] ||
    "Diagonale|Diagonal";
  return t(direction) + "  +" + config.triple;
}
function reviewSquare(snapshot, back) {
  const r = evaluate(snapshot.cells);
  const matches = [...r.matches];
  if (r.group.length) matches.push(r.group);
  let index = 0;
  panel(
    snapshot.n ? t("square") + " " + snapshot.n : "Esempio|Example",
    '<div class="board"><div class="grid">' +
      snapshot.cells.map((v) => cell(v)).join("") +
      "</div></div>" +
      '<div id="detail" aria-live="polite"></div>' +
      (matches.length > 1
        ? '<div class="browse">' +
          button("prev", "Precedente|Previous", "small") +
          '<span id="position"></span>' +
          button("forward", "Successiva|Next", "small") +
          "</div>"
        : "") +
      "<b>" +
      (r.points
        ? num(r.base) +
          " × " +
          r.mult +
          " = +" +
          num(r.points) +
          (r.perfect ? t(" · +1 vita| · +1 life") : "")
        : t("loss")) +
      "</b>",
    { back, prev: () => show(-1), forward: () => show(1) },
  );
  function show(delta) {
    if (!matches.length) return;
    index = (index + delta + matches.length) % matches.length;
    const ids = matches[index];
    $(".board .line")?.remove();
    all(".board .cell").forEach((el, i) =>
      el.classList.toggle("hit", ids.includes(i)),
    );
    drawMatch(ids);
    $("#detail").textContent = matchLabel(ids, r);
    if ($("#position"))
      $("#position").textContent = index + 1 + " / " + matches.length;
  }
  show(0);
}
async function resolveSquare() {
  lock(true);
  settle(g, activeStats());
  g.lastSquare = { n: g.n, cells: g.rows.flat() };
  if (g.result.points && g.result.points === g.max) g.bestSquare = g.lastSquare;
  save(db);
  let r = g.result,
    board = $(".board"),
    cells = all(".board .cell");
  $("#record small").nextSibling.textContent = num(activeStats().record);
  if (!r.points) {
    hint("loss");
    fx("loss", 75);
    $("#lives").innerHTML = hearts();
    let heart = all("#lives img")[g.lives] || $("#lives");
    animate(
      heart,
      [
        { opacity: 1, filter: "none", scale: "1.3" },
        { opacity: 0.37, scale: "1" },
      ],
      540,
    );
    animate(
      board,
      [0, -2, 2, -1, 1, 0].map((x) => ({ translate: x + "cqw" })),
      360,
    );
    await wait(1050);
  } else {
    fx("win", 30);
    let matches = [...r.matches];
    if (r.group.length) matches.push(r.group);
    for (let ids of matches) {
      cells.forEach((c, i) => c.classList.toggle("hit", ids.includes(i)));
      const line = drawMatch(ids);
      hint(matchLabel(ids, r));
      await wait(r.perfect ? 185 : 465);
      line.remove();
    }
    cells.forEach((el, i) =>
      el.classList.toggle(
        "hit",
        matches.some((ids) => ids.includes(i)),
      ),
    );
    if (r.mult > 1) fx("multi");
    if (r.perfect) {
      $("#lives").innerHTML = hearts();
      animate($("#lives"), pop, 560);
      hint("PERFECT SQUARE · " + t("+1 vita|+1 life"));
      fx("perfect", 90);
      cells.forEach((el, i) =>
        animate(el, [{ rotate: "0deg" }, { rotate: "360deg" }], 570, i * 50),
      );
      burst(board, 42, [asset(2), asset(3), asset(4), asset(5)]);
      await wait(1150);
    }
    hint(num(r.base) + " × " + r.mult + "   =   +" + num(r.points));
    animate($(".hint"), pop, 360);
    burst(board, r.mult * 4);
    let begin = performance.now();
    const scoreNode = $("#score");
    function tick(now) {
      if (!scoreNode.isConnected) return;
      let p = db.p.reduce ? 1 : Math.min(1, Math.max(0, (now - begin) / 470));
      scoreNode.textContent = num(g.score - Math.round(r.points * (1 - p)));
      if (p < 1) requestAnimationFrame(tick);
    }
    tick(begin);
    if (r.record) {
      $("#record").innerHTML = "<small>" + t("new") + "</small>" + num(g.score);
      animate($("#record"), pop, 580);
      fx("record");
    }
    await wait(1070);
  }
  next(g);
  if (g.date) finishDaily(db.daily);
  db.tutorial = false;
  save(db);
  if (g.phase === "over") return over();
  if ($(".tutorial")) $(".tutorial").remove();
  $(".tag").textContent = squareLabel();
  $("#record").innerHTML =
    "<small>" + t("record") + "</small>" + num(activeStats().record);
  refresh();
}
document.addEventListener("keydown", (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || busy)
    return;
  if (event.key === "Escape") {
    const action = $("#back") || $("#pause") || (paused && $("#resume"));
    if (action) action.click();
  } else if ($(".play")) {
    if (
      event.code === "Space" &&
      g.phase === "ready" &&
      !event.target.matches("button")
    ) {
      event.preventDefault();
      $(".lever").click();
    } else if (g.phase === "choose" && /^[123]$/.test(event.key)) {
      all(".row")[Number(event.key) - 1]?.click();
    }
  }
});
if (g?.phase === "over") over();
else home();
