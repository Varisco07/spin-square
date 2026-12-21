import { invite, parseInvite } from "./challenge.mjs";
import { privacyText } from "./privacy.mjs";
import { sweets } from "./candy.mjs";
import { goals, earn, equip, themes, candyTheme, advanceWorld } from "./progress.mjs";
import { today, openDaily, finishDaily } from "./daily.mjs";
import { makeCard } from "./card.mjs";
import { rollColumns } from "./reels.mjs";
import {
  stats,
  config,
  distribution,
  tripleValue,
  arcadeRun,
  usePower,
  scoreFor, targetFor,
  wild,
  mark,
  evaluate,
  start,
  spin,
  stop,
  pick,
  settle,
  next,
} from "./engine.mjs";
import { load, save, fresh, readBackup, restoreBackup } from "./storage.mjs";
import { unlock, fx, animate, burst } from "./feedback.mjs";
import { translate } from "./locale.mjs";
const $ = (q) => document.querySelector(q),
  all = (q) => [...document.querySelectorAll(q)],
  root = $("main");
let practice = null;
let db = load(),
  g = db.arcade.g,
  paused = false,
  busy = false;
const t = (k) => translate(k, db.p.lang),
  num = (n) => n.toLocaleString(db.p.lang ? "en-US" : "it-IT");
const asset = (i) =>
  typeof EMBEDDED === "undefined"
    ? "a/" + i + ".webp"
    : EMBEDDED["a/" + i + ".webp"];
const img = (i, c = "") =>
  '<img alt="" class="' + c + '" src="' + asset(i) + '">';
const button = (id, key = id, c = "cta blue") =>
  '<button id="' + id + '" class="' + c + '">' + t(key) + "</button>";
const icon = (id, i, label = id) =>
  '<button aria-label="' +
  t(label) +
  '" id="' +
  id +
  '">' +
  img(i) +
  "</button>";
const item = (k, v) =>
  '<div class="item">' + t(k) + "<b>" + num(v) + "</b></div>";
const candyActive = () => !practice && db.progress.theme === candyTheme;
function render(content, c = "panel") {
  clearInterval(clock);
  clearTimeout(autoTimer);
  if (releaseCard) {
    releaseCard();
    releaseCard = null;
  }
  ["ink", "tile", "rim", "accent", "wash"].forEach((key, i) =>
    document.body.style.setProperty(
      "--" + key,
      themes[db.progress.theme][i + 2],
    ),
  );
  document.body.style.setProperty(
    "--pink",
    ["#ff37bc", "#ff7256", "#31caff", "#ae78ff", "#ff78ac", "#c392ff", "#1fe4df"][db.progress.theme],
  );
  document.body.classList.toggle("space", db.progress.theme === 5);
  document.body.classList.toggle("ocean", db.progress.theme === 6);
  document.body.classList.toggle("custom", !!db.progress.theme);
  document.body.classList.toggle("candy", candyActive());
  document.documentElement.lang = db.p.lang ? "en" : "it";
  document.body.classList.toggle("reduce", !!db.p.reduce);
  document.body.classList.toggle("left", !!db.p.left);
  root.innerHTML = '<section class="' + c + '">' + content + "</section>";
  const section = root.firstElementChild;
  section.tabIndex = -1;
  section.setAttribute(
    "aria-label",
    $("h1")?.textContent || (c === "play" ? t("Partita|Game") : "Spin Square"),
  );
  section.focus({ preventScroll: true });
  if (c === "home") applyUpdate();
}
// Only refresh on the menu. A new worker can take over during a spin,
// during practice or while a player is reviewing a result.
function applyUpdate() {
  const page = document.documentElement.dataset;
  if (page.update === "ready" && $(".home")) {
    page.update = "applying";
    location.reload();
  }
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
const activeStats = () =>
  practice || (g?.mode ? db[g.mode] : g?.arcade ? db.arcade.s : g?.date ? db.daily.s : db.s);
const squareLabel = () =>
  practice
    ? "Tutorial"
    : g.mode ? (g.mode === "blitz" ? "Blitz · " + g.n : t("Amici|Friends") + " · " + g.n + "/5") : g.date
      ? t("Sfida|Daily") + " · " + g.n + " / " + g.limit
      : (g.arcade ? "Arcade · " : t("square") + " ") +
        g.n +
        (g.arcade && g.streak ? " · Combo ×" + g.resultCombo : "");
const dateLabel = (date) =>
  new Date(date + "T00:00:00Z").toLocaleDateString(
    db.p.lang ? "en-GB" : "it-IT",
    { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" },
  );
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
let clock, deadline;
function blitzMenu() {
  panel("Blitz", item("record", db.blitz?.record || 0) +
    "<p>" + t("90 secondi, vite infinite. Scegli le righe prima dello zero. Punti doppi per i quadrati chiusi negli ultimi 10 secondi. Un tris di 7 vale 777 punti extra!|90 seconds, unlimited lives. Double points for squares finished in the last 10 seconds. A line of sevens earns 777 bonus points!") +
    "</p>" + button("go", "Inizia · 90 s|Start · 90 s","cta"), {go: () => startExtra("blitz")});
}
function inviteField(code) {
  return '<div class="invite"><input readonly id="invite" aria-label="Codice" value="'+code+'">' +
    button("copy","Copia codice|Copy code","small") +
    (location.protocol.startsWith("http") ? button("link","Copia link|Copy link","small") : "") +
    '</div><small id="copied" role="status"></small>';
}
async function copyInvite(link) {
  const field = $("#invite");
  const text = (link ? location.href.split("#")[0]+"#" : "") + field.value.split("#").pop();
  try {
    await navigator.clipboard.writeText(text);
    if (field.isConnected) $("#copied").textContent = t("Copiato!|Copied!");
  } catch {
    field.value = text;
    field.select();
    $("#copied").textContent = t("Copia il testo selezionato|Copy the selected text");
    field.onblur = () => {field.value = text.split("#").pop()};
  }
}
import {duel} from './online.mjs'
const online=duel({render,bind,button,t,item,home,idle:()=>!busy,legacy:()=>friendsMenu(),startGame:seed=>startExtra('friends',seed)})
function friendsMenu(challenge) {
  const {seed, target} = challenge || {seed: randomSeed(), target: null};
  panel("Sfida amici|Friends",
    "<p>"+t("5 quadrati, stessi rulli per tutti. Nessuna eliminazione. Invia il codice prima di giocare o a fine partita per includere il punteggio da battere.|5 squares, identical reels, no elimination. Send the code now or after playing to include your score.")+"</p>"+
    (target == null ? "" : item("Da battere|Target",target)) +
    inviteField(invite(seed,target)) +
    button("go","Gioca la sfida|Play challenge","cta") +
    '<form id="joinForm"><input id="code" maxlength="512" aria-label="Codice sfida" placeholder="'+t("Incolla codice o link|Paste code or link")+'">'+
    button("join","Entra|Join","small")+'</form><small role="alert" id="err"></small>',
    {copy:()=>copyInvite(false),link:()=>copyInvite(true),go:()=>startExtra("friends",seed,target)});
  $("#joinForm").onsubmit=e=>{
    e.preventDefault();
    const entry = parseInvite($("#code").value);
    if (entry) friendsMenu(entry);
    else $("#err").textContent=t("Codice non valido|Invalid code");
  };
}
function startExtra(mode,seed=randomSeed(),target=null) {
  db[mode] ??= stats();
  db.tutorial=false;
  g=start(seed,db[mode]);
  g.mode=mode;
  g.target=target;
  g.autoSpin=true;
  if(mode==="blitz") g.remaining=90000;
  else g.limit=5;
  save(db);
  game();
}
function expired() {
  return g?.mode==="blitz" && !paused && performance.now() >= deadline;
}
function tickClock() {
  if (!$("#timer")) return;
  const left=Math.max(0,deadline-performance.now());
  $("#timer").textContent=Math.ceil(left/1000)+"s";
  $("#timer").classList.toggle("urgent",left<=10000);
  if (left<=10000 && !g.sprint && !busy) {
    g.sprint=true;
    fx("combo",14);
    const hover=all(".row").findIndex(el=>el.classList.contains("chosen"));
    if (hover>=0) paintBoard(hover);
  }
  if (g.sprint) {
    $(".play").classList.add("sprint");
    $(".tag span").textContent=squareLabel()+" · SPRINT ×2";
  }
  if (!left && !busy) finishBlitz();
}
function finishBlitz() {
  clearInterval(clock);
  g.phase="over";
  save(db);
  over();
}
function extraPause() {
  if(expired()) return finishBlitz();
  if(!paused && g.mode==="blitz") g.remaining=Math.max(0,deadline-performance.now());
  paused=true;
  render("<h1>"+t("pause")+"</h1>"+item("score",g.score)+
    button("resume","resume","cta")+button("quit","Abbandona partita|Leave game","small"));
  bind({resume:game,quit:()=>panel("Uscire?|Leave?",t("La partita in corso andrà persa.|Your current run will be lost.")+button("yes","menu"),{yes:online.active()?online.leave:home,back:extraPause})});
}
function extraReport() {
  const timed=g.mode==="blitz", delta=g.score-g.target;
  const title=timed?"Blitz · "+t("Tempo scaduto|Time up"):g.target==null?t("Sfida conclusa|Challenge complete"):delta===0?t("Pareggio|Draw"):delta>0?t("Hai vinto!|You win!"):t("Hai perso|You lost");
  render("<h1>"+title+"</h1>"+'<div class="report">'+item("score",g.score)+
    (timed?item("record",db.blitz.record):g.target!=null?item("Avversario|Opponent",g.target):item("total",g.n))+"</div>"+
    bestSquareReport(g.bestSquare)+
    (timed?button("share","share","small"):"<small>"+t("Sfida un amico a batterti|Challenge a friend")+"</small>"+inviteField(invite(g.seed,g.score)))+
    button("again","again","cta")+button("menu"));
  bind({menu:home,share:scoreCard,copy:()=>copyInvite(false),link:()=>copyInvite(true),
    again:()=>timed?startExtra("blitz"):startExtra("friends",g.seed,g.target)});
}
function jackpot(board) {
  hint("777  ·  JACKPOT  +777");
  fx("perfect",60);
  burst(board,24,[asset(31)]);
  animate($(".hint"),pop,350);
  board.classList.add("jackpot");
  setTimeout(()=>board.classList.remove("jackpot"),850);
}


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
function bestCombo() {
  if (!g.arcade) return Math.min(config.cap, g.best || 0);
  return g.bestCombo ?? (g.longest ? config.combo[Math.min(g.longest - 1, config.combo.length - 1)] : 0);
}
const comboLabel = "Miglior combo|Best combo";
async function scoreCard() {
  const daily = !!g.date;
  const title = g.mode==="blitz" ? "Blitz" : daily ? t("daily") + " · " + dateLabel(g.date) : "Arcade";
  const summary = t(comboLabel) + "  ×" + bestCombo();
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

function powerGuide() {
  panel(
    "Arcade",
    item("record", db.arcade.s.record) +
      "<p>" +
      t(
        "Ogni potere si usa una volta a partita, a rulli fermi. Modifica i rulli prima di scegliere una riga.|Each power is available once per game after the reels stop. Edit the reels before choosing a row.",
      ) +
      "</p>" +
      Object.keys(powers)
        .map(
          (id, i) =>
            '<div class="guidePower">' +
            img(22 + i) +
            "<span><b>" +
            t(powers[id]) +
            "</b> · " +
            t(descriptions[id]) +
            "</span></div>",
        )
        .join("") +
      "<p>" +
      t(
        "Dal secondo quadrato a punti consecutivo: ×2, ×3, ×5, poi ×10. Una perdita azzera la serie.|Starting with the second consecutive scoring square: ×2, ×3, ×5, then ×10. A miss resets the streak.",
      ) +
      "</p>",
    { back: settings },
  );
}
function newArcade() {
  db.tutorial = false;
  g = db.arcade.g = arcadeRun(
    crypto.getRandomValues(new Uint32Array(1))[0],
    db.arcade.s,
  );
  g.missions = true;
  save(db);
  game();
}
function progressMenu() {
  const pr = db.progress;
  panel(
    "Traguardi|Milestones",
    goals
      .map(([key, label, target]) => {
        const value = Math.min(pr.values[key] || 0, target);
        return (
          '<div class="item">' +
          t(label) +
          "<b>" +
          (value === target ? t("Fatto|Done") : value + " / " + target) +
          "</b></div>"
        );
      })
      .join("") + button("themes", "Temi|Themes"),
    { themes: () => themeMenu(progressMenu) },
  );
}
function themeMenu(returnTo = home) {
  const pr = db.progress;
  panel(
    "Stili|Styles",
    item("Punti disponibili|Available points", pr.balance) +
      themes.map(([name, price, ink, tile, rim, accent, wash], i) => {
        const owned = price === 0 || pr.owned.includes(i);
        const locked = !owned && (price === null || pr.balance < price);
        const label = pr.theme === i ? t("✓ Attivo|✓ Active")
          : owned ? t("Usa|Use")
          : price === null ? (i === candyTheme ? "" : t(themes[i-1][0]) + " · ") + t("9 uguali o 3 tris orizzontali|9 alike or 3 horizontal lines")
          : num(price) + " pt";
        const icons = packs[i]
          ? packs[i].images.slice(0,3).map(src => '<img alt="" src="' + src + '">').join("")
          : [0,1,2].map(n => img(n)).join("");
        return '<button class="styleCard" id="theme' + i +
          '" aria-pressed="' + (pr.theme === i) +
          '" style="--sample:' + tile + ';--tint:' + accent + ';--base:' + ink +
          ';--glow:' + wash + ';--edge:' + rim + '"' + (locked ? " disabled" : "") +
          '><span class="sample">' + icons + '</span><span>' + t(name) +
          '<b>' + label + '</b></span></button>';
      }).join("") + '<small>' + t("Candy → Spazio → Oceano. Ripeti la combinazione nel mondo precedente.|Candy → Space → Ocean. Repeat the pattern in the previous world.") + '</small>',
    { back: returnTo },
  );
  themes.forEach(([name, price], i) => {
    $("#theme" + i).onclick = () => {
      const apply = () => {
        if (equip(pr, i)) {
          save(db);
          fx("unlock", 18);
          themeMenu(returnTo);
        }
      };
      if (price === 0 || pr.owned.includes(i)) apply();
      else
        panel(
          name,
          t("Sbloccare per |Unlock for ") +
            num(price) +
            " pt?" +
            button("buy", "Sblocca|Unlock", "cta"),
          { back: () => themeMenu(returnTo), buy: apply },
        );
    };
  });
}
const powers = {
  wild: "Jolly|Wild",
  swap: "Scambia|Swap",
  reroll: "Rigira|Reroll",
  life: "+1 vita|+1 life",
  double: "×2",
};
const descriptions = {
  wild: "Sostituisce il simbolo più utile.|Takes the most valuable identity.",
  swap: "Scambia due simboli sui rulli.|Swap two symbols on the reels.",
  reroll: "Genera nove nuovi simboli.|Roll nine new symbols.",
  life: "Aggiunge una vita.|Gain one life.",
  double:
    "Scegli la riga marcata per raddoppiare i punti.|Pick the marked row to double the score.",
};
let armed = null,
  first = null;
function toolsUI() {
  const tray = $(".tools");
  if (!tray) return;
  tray.innerHTML = Object.entries(powers)
    .map(([id, name], i) => {
      const label =
        t(name) +
        " · " +
        t(descriptions[id]) +
        " " +
        t("Usi|Uses") +
        " " +
        g.charges[id];
      return (
        '<button class="tool" id="' +
        id +
        '" aria-label="' +
        label +
        '" title="' +
        label +
        '" aria-pressed="' +
        (armed === id) +
        '" ' +
        (!g.charges[id] || g.phase !== "choose" ? "disabled" : "") +
        ">" +
        img(22 + i) +
        "<b>" +
        g.charges[id] +
        "</b></button>"
      );
    })
    .join("");
  for (const id of Object.keys(powers)) {
    const control = $("#" + id);
    control.onfocus = control.onmouseenter = () => {
      if (!busy && !armed) hint(descriptions[id]);
    };
    control.onblur = control.onmouseleave = () => {
      if (!busy && !armed) hint(g.phase === "ready" ? "pull" : "choose");
    };
    $("#" + id).onclick = () => {
      if (busy || g.phase !== "choose") return;
      if (id === "life" || id === "reroll") {
        applyPower(id);
        return;
      }
      armed = armed === id ? null : id;
      first = null;
      refresh();
    };
  }
  if (!armed) return;
  hint(
    armed === "swap"
      ? "Tocca due simboli|Tap two symbols"
      : armed === "wild"
        ? "Tocca un simbolo per il jolly|Tap a symbol for wild"
        : "Tocca un simbolo per ×2|Tap a symbol for ×2",
  );
  all(".row").forEach((el) => el.remove());
  all(".col").forEach((col, x) =>
    [...col.children].forEach((el, y) => {
      const index = y * 3 + x;
      const b = document.createElement("button");
      b.className = "edit";
      b.ariaLabel = t(powers[armed]) + " " + el.firstChild.alt;
      b.onclick = () => {
        if (armed === "swap" && first === null) {
          first = index;
          el.classList.add("hit");
          hint("Ora il secondo|Now the second");
          return;
        }
        applyPower(armed, first ?? index, index);
      };
      el.append(b);
    }),
  );
}
function applyPower(id, a, b) {
  if (!usePower(g, id, a, b)) {
    hint("Scegli un altro simbolo|Pick another symbol");
    return;
  }
  armed = null;
  first = null;
  fx("power", 22);
  const tool = $("#" + id);
  if (!db.p.reduce) {
    const ghost = tool.querySelector("img").cloneNode();
    const box = tool.querySelector("img").getBoundingClientRect();
    Object.assign(ghost.style, {
      position: "fixed",
      left: box.x + "px",
      top: box.y + "px",
      width: box.width + "px",
      zIndex: 5,
    });
    document.body.append(ghost);
    const pose = {
      wild: "rotate(135deg) scale(1.7)",
      swap: "rotateY(180deg)",
      reroll: "rotate(360deg)",
      life: "scale(1.55)",
      double: "scale(2)",
    }[id];
    ghost.animate(
      [
        { transform: "none" },
        { transform: "translateY(-65%) " + pose, offset: 0.7 },
        { transform: "translateY(-95%) " + pose, opacity: 0 },
      ],
      380,
    ).onfinish = () => ghost.remove();
  }
  if (id === "reroll") {
    roll();
    return;
  }
  save(db);
  $("#lives").innerHTML = hearts();
  refresh();
}
function formula(r) {
  return (
    num(r.base) +
    " × " +
    r.mult +
    (r.combo > 1 ? " × " + r.combo : "") +
    (r.double > 1 ? " × 2" : "") +
    (r.sprint ? " × 2" : "") +
    (r.collected ? " + 400" : "") +
    (r.jackpot ? " + 777" : "") +
    " = +" +
    num(r.points)
  );
}
function flyPoints(amount) {
  if (db.p.reduce) return;
  const from = $(".hint").getBoundingClientRect(),
    to = $("#score").getBoundingClientRect();
  const el = document.createElement("b");
  el.className = "flying";
  el.textContent = "+" + num(amount);
  const x = from.left + from.width / 2,
    y = from.top;
  Object.assign(el.style, { left: x + "px", top: y + "px" });
  document.body.append(el);
  el.animate(
    [
      { transform: "translate(-50%,0)" },
      {
        transform:
          "translate(" + (to.left - x) + "px," + (to.top - y) + "px) scale(.8)",
        opacity: 0.2,
      },
    ],
    { duration: 420, easing: "ease-in" },
  ).onfinish = () => el.remove();
}

// Fixed practice seed. The engine supplies all three final scores and their lines.
function compareRows(index = practice.choice) {
  const options = range(3).map(i => {
    const row = g.reels.slice(3*i, 3*i+3)
    const cells = [...g.rows[0], ...g.rows[1], ...row]
    return {row,cells,r:evaluate(cells)}
  })
  const {cells,r} = options[index]
  const hits = new Set([...r.matches.flat(),...r.group])
  const explanation = [
    "Cinque ciliegie sparse valgono il doppio di un tris di ciliegie, anche senza una linea completa.|Five cherries anywhere score twice the value of a cherry line, even without a complete line.",
    "Due diagonali e un gruppo di cinque diamanti. Il diamante al centro vale per tutte e tre le combinazioni.|Two diagonals and a group of five diamonds. The middle diamond counts in all three matches.",
    "Tre stelle sulla stessa riga valgono 120 punti. Con un solo tris il moltiplicatore è ×1.|Three stars in a row score 120. One line gives ×1."
  ]
  const base=[...r.linePoints,...(r.group.length?[r.groupPoints]:[])].join(' + ')
  render('<small>'+t('Tutorial · Il tuo punteggio|Tutorial · Your score')+' · '+num(g.score)+' pt</small>'+
    '<h1>'+t('Confronta le righe|Compare rows')+'</h1>'+
    '<div class="board"><div class="grid">'+cells.map((v,i)=>cell(v,hits.has(i)?'hit':'')).join('')+'</div></div>'+
    '<div class="lessonMath" aria-live="polite">'+(r.count>1?base+' = '+num(r.base)+'<br>':'')+formula(r)+'</div>'+
    '<p>'+t(explanation[index])+'</p>'+
    '<small>'+t('Tocca una riga per provarla|Tap a row to try it')+'</small>'+
    '<div class="lessonRows">'+options.map(({row,r},i)=>
      '<button aria-pressed="'+(i===index)+'" aria-label="'+t('Riga|Row')+' '+(i+1)+', '+num(r.points)+' pt">'+
      row.map(symbolImage).join('')+'<b>'+num(r.points)+' pt</b></button>').join('')+'</div>'+
    button('more','Avanti · Bonus e vite|Next · Bonuses and lives','cta')+
    button('finish','menu','small'),'panel lesson')
  r.matches.forEach(drawMatch)
  all('.lessonRows button').forEach((el,i)=>el.onclick=()=>{
    compareRows(i)
    $('.lessonRows button[aria-pressed=true]').focus({preventScroll:true})
  })
  bind({more:()=>arcadeLesson(index),finish:home})
}
function arcadeLesson(index){
  const sections=[
    ['Tris e gruppi|Lines and groups','Tre uguali in riga, colonna o diagonale fanno un tris. Cinque uguali ovunque valgono due tris. Ogni simbolo in più aggiunge mezzo tris.|Match three across, down or diagonally. Five anywhere score twice the line value. Each extra symbol adds half a line.'],
    ['Più combinazioni, più punti|More matches, more points','Somma i punti e moltiplica per il numero di combinazioni, fino a ×4. Tocca TRIS per vedere quanto vale ogni simbolo.|Add the points and multiply by the number of matches, up to ×4. Tap LINE to check each symbol’s value.'],
    ['Serie Arcade|Arcade streak','Fai punti in quadrati consecutivi per salire da ×1 a ×2, ×3, ×5 e ×10. Un quadrato a zero interrompe la serie e ti costa una vita.|Score on consecutive squares to climb from ×1 to ×2, ×3, ×5 and ×10. A blank square breaks the streak and costs one life.'],
    ['Missione Arcade · +400|Arcade mission · +400','Raccogli tre simboli indicati, anche sparsi. Per esempio, tre stelle in linea nel primo quadrato valgono 120 + 400 = 520 punti.|Collect three of the marked symbol anywhere. On the first square a line of three stars scores 120 + 400 = 520 points.'],
    ['Vite in Arcade|Arcade lives','Parti con tre vite. Nove simboli uguali ti regalano una vita. A zero vite la partita finisce.|Start with three lives. Nine identical symbols earn an extra life. At zero lives the game ends.']
  ]
  render('<h1>'+t('Gioca per il record|Beat your best')+'</h1>'+
    sections.map(([title,body])=>'<div class="lessonRule"><b>'+t(title)+'</b><p>'+t(body)+'</p></div>').join('')+
    button('arcade',db.arcade.g?'Continua Arcade|Resume Arcade':'Gioca in Arcade|Play Arcade','cta')+
    '<div class="browse">'+button('back','back','small')+button('finish','menu','small')+'</div>','panel lesson')
  bind({back:()=>compareRows(index),finish:home,arcade:()=>{
    practice=null;busy=false;paused=false
    if(db.arcade.g){g=db.arcade.g;game()}else newArcade()
  }})
}

function training() {
  practice = fresh().s;
  g = start(1540151, practice);
  game();
}
function modeButton(id, key, index, run, style = "dailyLink") {
  const saved = run && run.phase !== "over";
  return (
    '<button class="mode ' +
    style +
    '" id="' +
    id +
    '">' +
    img(index) +
    "<span>" +
    t(key) +
    (saved
      ? "<small>" +
        (id === "resume" ? t("resume") + " · " : "") +
        num(run.score) +
        " pt · " +
        t("square") +
        " " +
        run.n +
        "</small>"
      : "") +
    "</span></button>"
  );
}
function home() {
  busy = false;
  practice = null;
  g = db.arcade.g;
  paused = false;
  if (g?.phase === "over") {
    g = db.arcade.g = null;
    save(db);
  }
  let resume = !!g;
  render(
    '<div class="emblem" aria-hidden="true">' +
      [2, 4, 0, 1, 1, 1, 3, 5, 2]
        .map((n) => "<span>" + symbolImage(n) + "</span>")
        .join("") +
      "</div>" +
      img("logo", "logo") +
      '<div class="badge">' +
      img(6) +
      "<div><small>" +
      t("record").toUpperCase() +
      "</small>" +
      num(db.arcade.s.record) +
      '</div></div><div class="modes">' +
      modeButton(resume ? "resume" : "play", "Arcade", 29, g, "cta") +
      modeButton("daily", "daily", 28, db.daily.g) +
      '<div class="extraModes"><button id="blitz">'+img(2)+'Blitz <small>90s</small></button><button id="friends">'+img(1)+t("Gioca online|Online")+'</button></div>' +
      '</div><button id="palette">' + img(30) + '<span>' +
      t("Stili|Styles") + '<small>' + t(themes[db.progress.theme][0]) +
      '</small></span><span class="swatches">' +
      themes.map(([, , , , , accent, wash], i) =>
        '<i class="' + (i === db.progress.theme ? 'active' : '') +
        '" style="background:linear-gradient(135deg,' + accent + ' 45%,' + wash + ' 46%)"></i>').join("") +
      '</span>›</button><div class="homeLinks">' +
      button("tutorial","Tutorial","") + button("stats","stats","") + button("progress","Traguardi|Goals","") +
      '</div><footer>© 2026 Varisco Nicoló</footer>',
    "home",
  );
  bind({ tutorial:training, blitz: blitzMenu, friends: online.menu, daily: dailyMenu, resume: game, play: newArcade, palette: () => themeMenu(home), stats: () => showStats(0), progress: progressMenu });
}
function showStats(index) {
  const sources = [db.arcade, db.daily],
    names = ["Arcade", "daily"];
  panel(
    "stats",
    '<div class="actions">' +
      names.map((n, i) => button("stat" + i, n, "small")).join("") +
      "</div>" +
      Object.entries(sources[index].s)
        .map(([k, v]) => item(k, v))
        .join("") +
      (sources[index].g?.lastSquare ? button("review", "Ultimo quadrato|Last square", "small") : ""),
    {
      review: () => reviewSquare(sources[index].g.lastSquare, () => showStats(index)),
      stat0: () => showStats(0),
      stat1: () => showStats(1),
    },
  );
  $("#stat" + index).setAttribute("aria-pressed", "true");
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
      button("powerGuide", "Potenziamenti Arcade|Arcade powers", "small") +
      button("tutorial", "Tutorial", "small") +
      '<div class="actions">' +
      button("exportData", "Esporta|Export", "small") +
      button("importData", "Importa|Import", "small") +
      "</div>" +
      button("privacy", "Privacy", "small") +
      button("reset", "reset", "small") +
      '<div id="offlineInfo" role="status"></div><footer>© 2026 Varisco Nicoló · ' +
      t("Tutti i diritti riservati.|All rights reserved.") +
      "</footer>",
    {
      ...actions,
      rules,
      powerGuide,
      privacy: () =>
        panel("Privacy", "<article>" + privacyText(db.p.lang) + "</article>", {
          back: settings,
        }),
      tutorial: training,
      exportData: () => {
        const a = document.createElement("a");
        a.download = "SpinSquare.json";
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify({ version: 1, data: db })], {
            type: "application/json",
          }),
        );
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      },
      importData: () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".json";
        input.onchange = async () => {
          const file = input.files[0];
          if (!file) return;
          try {
            if (file.size > 500000) throw Error();
            const data = readBackup(await file.text());
            panel(
              "Importa|Import",
              t(
                "Sostituire tutti i dati locali con questo backup?|Replace all local data with this backup?",
              ) + button("yes", "Importa|Import"),
              {
                back: settings,
                yes: () => {
                  try {
                    restoreBackup(data);
                  } catch {
                    alert(t("Memoria non disponibile|Storage unavailable"));
                  }
                },
              },
            );
          } catch {
            alert(t("Backup non valido|Invalid backup"));
          }
        };
        input.click();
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
    ["guide", "values", "points", "combo"]
      .map((k) => "<p>" + (k === "values" && pack() && !candyActive() ? t("Il 7 vale 500 punti. Tocca la legenda per scoprire gli altri valori.|Sevens score 500. Tap the legend for all values.") : k === "values" && candyActive() ? t("Tris di 7 = 500 punti. Tris di ciambelle = 300. Cupcake e cioccolato entrano ai quadrati 5 e 11.|Sevens score 500 and donuts 300. Cupcakes and chocolate appear at squares 5 and 11.") : t(k)) + "</p>")
      .join("") + "<p>" + t("Arcade · Raccogli 3 simboli indicati in qualsiasi posizione per +400 punti. Il jolly non conta. Un tris di 7 vale +777 una volta per quadrato in Arcade, Blitz e Sfida amici. Auto Spin aziona solo la leva. Scegli tu la riga. Fai 9 uguali o 3 tris orizzontali nello stesso quadrato per passare al mondo successivo. Candy → Spazio → Oceano.|Arcade · Collect 3 target symbols anywhere for +400. Wilds do not count. Three sevens award +777 once per square in Arcade, Blitz and Friends. Auto Spin pulls the lever. You pick the row. Get 9 alike or 3 horizontal lines in one square to advance. Candy → Space → Ocean.") + "</p>" + button("example", "Vedi esempio|View example", "small"),
    {
      back: settings,
      example: () =>
        reviewSquare({ cells: [0, 1, 0, 1, 1, 1, 2, 1, 3] }, rules),
    },
  );
}
function offlineInfo() {
  const label = $("#offlineInfo");
  if (label && document.documentElement.dataset.update) {
    label.textContent = t(
      "Aggiornamento pronto. Si applicherà al ritorno al menu principale.|Update ready. It will apply when you return to the main menu.",
    );
  } else if (label)
    label.textContent = t(
      !document.querySelector('link[rel="manifest"]') ||
        document.documentElement.dataset.offline === "ready"
        ? "Offline disponibile|Ready offline"
        : "Offline non confermato|Offline access unconfirmed",
    );
}
window.addEventListener("offline-ready", () => {
  offlineInfo();
  applyUpdate();
});
function pause() {
  if(g.mode) return extraPause();
  paused = true;
  render(
    "<h1>" + t(g.date ? "daily" : "pause") + "</h1>" +
      item("score", g.score) +
      button("resume", "resume", "cta") +
      '<button class="small pauseSettings" id="settings">' + img(7) + t("settings") + '</button>' +
      (g.arcade ? button("restart", "Nuova partita|New game", "small") : "") +
      button("menu"),
  );
  bind({
    resume: game,
    settings,
    restart: () =>
      panel(
        "Nuova partita?|New game?",
        t("Sostituire la partita salvata?|Replace the saved game?") +
          button("yes", "play", "cta"),
        { yes: newArcade },
      ),
    menu: home,
  });
}
function bestSquareReport(square) {
  if (!square) return "";
  const result = square.result || evaluate(square.cells);
  const hits = new Set([...result.matches.flat(), ...result.group, ...(result.collected || [])]);
  return (
    '<figure class="bestSquare"><figcaption>' +
    t("Miglior quadrato|Best square") + " · " +
    "<b>" + num(result.points) + " pt</b></figcaption>" +
    '<div class="board"><div class="grid">' +
    square.cells.map((v, i) => cell(v, hits.has(i) ? "hit" : "")).join("") +
    "</div></div></figure>"
  );
}
function over(sound = true) {
  busy = false;
  if (sound) fx("over", 100);
  if(online.active()) return online.finish();
  if(g.mode) return extraReport();
  render(
    "<h1>" +
      (g.date
        ? t(g.n === g.limit && g.lives ? "complete" : "done")
        : g.arcade
          ? "Arcade · Game Over"
          : "Game Over") +
      "</h1>" +
      (g.date ? "<small>" + dateLabel(g.date) + "</small>" : "") +
      (g.score > g.initial ? "<b>" + t("new") + "</b>" : "") +
      '<div class="report">' +
      item("Punteggio attuale|Current score", g.score) +
      item(comboLabel, "×" + bestCombo()) +
      "</div>" +
      bestSquareReport(g.bestSquare) +
      button("share", "share", "small") +
      (g.date
        ? button("menu", "menu", "cta blue")
        : button("again", "again", "cta") + button("menu")),
  );
  bind({
    share: scoreCard,
    again: newArcade,
    menu: home,
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pop = [{ scale: ".78" }, { scale: "1.14" }, { scale: "1" }];
const range = (n) => Array.from({ length: n }, (_, i) => i);
const symbols = [
  "Ciliegie|Cherries",
  "Diamante|Diamond",
  "Stella|Star",
  "Quadrifoglio|Clover",
  "Uva|Grapes",
  "Campana|Bell",
  "Sette|Seven",
];
const symbolName = (v) =>
  v === wild
    ? t("Jolly|Wild")
    : t((pack()?.names || symbols)[v >= mark ? v - mark : v]) + (v >= mark ? " ×2" : "");
const sprites = (prefix,names) => ({names, images:range(6).map(i=>asset(prefix+i))});
const packs = {
  4:sprites("candy",sweets),
  5:sprites("space",["Razzo|Rocket","Saturno|Saturn","Stella cadente|Shooting star","UFO","Cristallo|Crystal","Astronauta|Astronaut","Sette|Seven"]),
  6:sprites("sea",["Granchio|Crab","Perla|Pearl","Stella marina|Starfish","Tartaruga|Turtle","Polpo|Octopus","Tesoro|Treasure","Sette|Seven"])
};
const pack = () => !practice && packs[db.progress.theme];
const symbolImage = (id) => pack()?.images?.[id]
  ? '<img alt="" src="' + pack().images[id] + '">'
  : img(id === 6 ? 31 : id);
const ranked = () => distribution(g.n).sort((a, b) => b.points - a.points);
function updateLegend() {
  const legend = $("#legend");
  const entries = ranked();
  legend.setAttribute(
    "aria-label",
    t("Punti per tris e probabilità|Line scores and odds") +
      " · " +
      entries.map(({ id, points }) => symbolName(id) + " " + points).join(", "),
  );
  legend.innerHTML =
    "<small>" +
    t("TRIS|LINE") +
    "</small>" +
    entries
      .map(
        ({ id, points }) =>
          "<span>" + symbolImage(id) + "<b>" + points + "</b></span>",
      )
      .join("");
}
function valuePanel() {
  const entries = ranked();
  const percent = new Intl.NumberFormat(db.p.lang ? "en" : "it", {
    style: "percent",
    maximumFractionDigits: 2,
  });
  panel(
    "Valore dei tris|Line values",
    "<p>" +
      t(
        "Punti per tre simboli in linea e probabilità per singola casella in questo quadrato.|Points per line of three and chance per cell in this square.",
      ) +
      "</p>" +
      distribution(Infinity)
        .sort((a, b) => b.points - a.points)
        .map(({ id, points }) => {
          const active = entries.find((s) => s.id === id);
          const from = config.levels
            .slice()
            .reverse()
            .find(([n]) => distribution(n).some((s) => s.id === id))[0];
          return (
            '<div class="item symbolValue">' +
            symbolImage(id) +
            "<span>" +
            symbolName(id) +
            "</span><b>" +
            points +
            " pt</b><small>" +
            (active
              ? percent.format(active.chance)
              : t("Dal n. |From #") + from) +
            "</small></div>"
          );
        })
        .join("") +
      "<p>" +
      t("points") +
      "</p>",
    { back: game },
  );
}
const cell = (v, c = "") =>
  '<div class="cell ' +
  c +
  '">' +
  (v == null
    ? ""
    : symbolImage(v >= mark ? v - mark : v).replace(
        'alt=""',
        'alt="' + symbolName(v) + '"',
      ) + (v >= mark ? img(19, "double") : "")) +
  "</div>";
const count = () => g.rows.filter(Boolean).length;
const dest = () => config.order[count()];
function lock(value) {
  busy = value;
  if (practice && value) delete $(".play").dataset.cue;
  $("#pause").disabled = value;
  $("#legend").disabled = value;
  $("#speed").disabled = value;
  all(".tool").forEach((b) => (b.disabled = value));
  if ($("#skip")) $("#skip").disabled = value;
}
function hint(k) {
  $(".hint").textContent = t(k);
}
function hearts() {
  if(g.mode==="blitz") return '<span id="timer"></span>';
  if(g.mode==="friends") return g.target==null ? "∞" : "⚑ "+num(g.target);
  if (g.lives > config.lives) return img(20) + " × " + g.lives;
  return range(config.lives)
    .map((i) => img(20, i >= g.lives ? "dead" : ""))
    .join("");
}
function game() {
  if(online.lost())return
  armed = null;
  first = null;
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
      icon("pause", 7, "Pausa e impostazioni|Pause and settings") +
      '</header><div class="tag">' +
      "<span>" +
      squareLabel() +
      "</span>" +
      (g.missions ? '<div id="quest"></div>' : "") +
      (g.date ? '<div id="rounds"></div>' : "") +
      '<button id="speed"></button>' +
      '</div><div class="board"><div class="grid"></div><button id="legend"></button></div><div class="hint" aria-live="polite"></div><div class="machine"><div class="grid"></div><button class="lever" aria-label="' +
      t("pull") +
      '">' +
      img(13) +
      img(12, "stick") +
      "</button>" +
      (practice ? "" : '<button id="autoSpin" aria-pressed="false">Auto Spin</button>') +
      "</div>" +
      (g.arcade
        ? '<div class="tools"></div>'
        : practice
          ? '<div class="tutorial"><span aria-live="polite"></span>' +
            button("skip", "skip", "small") +
            "</div>"
          : ""),
    "play",
  );
  if(g.mode==="blitz"){deadline=performance.now()+g.remaining;clock=setInterval(tickClock,80);tickClock()}
  trackDaily();
  bind({
    pause,
    legend: valuePanel,
    skip: () => {
      db.tutorial = false;
      save(db);
      home();
    },
  });
  const auto = $("#autoSpin");
  if (auto) {
    auto.setAttribute("aria-pressed", !!g.autoSpin);
    auto.onclick = () => {
      unlock(db.p);
      g.autoSpin = !g.autoSpin;
      auto.setAttribute("aria-pressed", g.autoSpin);
      save(db);
      scheduleAuto();
    };
  }
  speedLabel();
  $("#speed").hidden=g.mode==="blitz";
  $("#speed").onclick = () => {
    if (busy) return;
    db.p.fast = !db.p.fast;
    save(db);
    speedLabel();
    fx("speed", 8);
  };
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
  else if (!db.p.reduce)
    all(".board .cell").forEach((el, i) =>
      animate(
        el,
        [
          { opacity: 0, scale: 0.7 },
          { opacity: 1, scale: 1 },
        ],
        220,
        i * 22,
      ),
    );
}
let autoTimer;
function scheduleAuto() {
  clearTimeout(autoTimer);
  const canRoll = () => g?.autoSpin && !practice && !busy && !paused && !document.hidden && $("#autoSpin") && g.phase === "ready";
  if (!canRoll()) return;
  autoTimer = setTimeout(() => { if (canRoll()) roll(); }, g.mode==="blitz" ? 300 : db.p.fast ? 260 : 510);
}
document.addEventListener("visibilitychange", scheduleAuto);
function refresh() {
  if(online.lost()){busy=false;return}
  updateLegend();
  if (g.phase === "rolling") {
    stop(g);
    save(db);
  }
  lock(false);
  scheduleAuto();
  let ready = g.phase === "ready";
  $(".lever").classList.toggle("live", ready);
  $(".lever").disabled = !ready;
  paintBoard();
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
  hint(g.missions && g.n===1 && count()===0 && ready ? "Raccogli 3 simboli indicati · +400|Collect 3 target symbols · +400" : ready ? "pull" : "choose");
  if ($(".tutorial")) {
    const step = count();
    const text = $(".tutorial span");
    const stage = $(".play");
    const turn = Math.min(step + 1, 3);
    stage.dataset.cue = ready ? "pull" : g.phase;
    const label = $(".tag span");
    label.innerHTML =
      "Tutorial · " +
      turn +
      "/3" +
      '<b class="steps" aria-hidden="true">' +
      range(3)
        .map(
          (i) =>
            '<i class="' +
            (i < step ? "done" : i === step ? "current" : "") +
            '"></i>',
        )
        .join("") +
      "</b>";
    if (!db.p.reduce) {
      animate(
        text,
        [
          { opacity: 0, translate: "0 5px" },
          { opacity: 1, translate: "0 0" },
        ],
        250,
      );
      animate($(".hint"), pop, 300);
      if (ready && step === 1)
        animate(
          $("#legend"),
          [
            { scale: 1 },
            { scale: 1.07, boxShadow: "0 0 12px var(--accent)" },
            { scale: 1 },
          ],
          800,
          250,
        );
    }
    const tips = ready ? [
      "Tira la leva. Sceglierai una riga di tre simboli per riempire il quadrato in alto.|Pull the lever. Pick a row of three symbols to fill the board above.",
      "Ora riempi la parte alta. Cerca diamanti da allineare con quello centrale.|Fill the top next. Look for diamonds to line up with the middle one.",
      "Ultimo giro. Tre uguali in riga, colonna o diagonale fanno un tris.|Last spin. Match three across, down or diagonally to score."
    ] : [
      "Tocca la riga illuminata. Il diamante al centro può completare due diagonali.|Tap the lit row. The middle diamond can complete two diagonals.",
      "Tocca la riga illuminata per mettere due diamanti negli angoli in alto.|Tap the lit row to put diamonds in both top corners.",
      "Tieni premuta una riga per vedere i punti. Rilascia e tocca per scegliere.|Hold a row to preview its score. Release and tap to choose.",
      "Guarda quali simboli fanno punti. Poi confronta le tre scelte.|Watch the scoring symbols, then compare all three choices."
    ]
    text.textContent = t(tips[step])
    if(!ready && step<2)hint("Tocca la seconda riga|Tap the second row")
    if(!ready && step===2)hint("Quale riga vale di più?|Which row scores most?")
  }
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
          .map(symbolName)
          .join(", ");
      if(practice && count()<2){
        b.disabled = i!==1
        b.classList.add(i===1?'guided':'mutedRow')
      }
      connectRow(b, i);
      $(".machine .grid").append(b);
    });
  toolsUI();
}
function paintBoard(row = -1) {
  const d = dest(),
    values = range(9).map((i) => g.rows[Math.floor(i / 3)]?.[i % 3] ?? null);
  if (row >= 0) values.splice(d * 3, 3, ...g.reels.slice(row * 3, row * 3 + 3));
  $(".board .grid").innerHTML = values
    .map((v, i) =>
      cell(
        v,
        Math.floor(i / 3) === d ? (row >= 0 ? "target preview" : "target") : "",
      ),
    )
    .join("");
  all(".row").forEach((el, i) => el.classList.toggle("chosen", i === row));
  if ($("#quest")) {
    const id=targetFor(g);
    const count=values.filter(v=>v===id || v===id+mark).length;
    $("#quest").innerHTML=symbolImage(id)+" "+Math.min(3,count)+"/3 · +400";
    $("#quest").classList.toggle("done",count>=3);
    $("#quest").title=t("Raccogli 3 simboli ovunque|Collect 3 anywhere")+" · "+symbolName(id);
  }
  if (row < 0) return;
  const result = scoreFor(
    g,
    values.map((v, i) => v ?? -10 - i),
  );
  const ids = new Set([...result.matches.flat(), ...result.group, ...(result.collected || [])]);
  all(".board .cell").forEach((el, i) =>
    el.classList.toggle("hit", ids.has(i)),
  );
  result.matches.forEach(drawMatch);
  hint(
    t("Anteprima|Preview") +
      (result.points || count() === 2 ? "  ·  +" + num(result.points) : ""),
  );
}
function connectRow(b, i) {
  let timer,
    held = false;
  function preview() {
    if (b.isConnected && !busy && g.phase === "choose") paintBoard(i);
  }
  function clear() {
    clearTimeout(timer);
    if (!busy && b.isConnected && b.classList.contains("chosen")) {
      paintBoard();
      hint("choose");
    }
  }
  b.onpointerenter = (e) => {
    if (e.pointerType === "mouse") preview();
  };
  b.onpointerleave = clear;
  b.onpointerdown = (e) => {
    if (!e.isPrimary || busy) return;
    held = false;
    if (e.pointerType === "mouse") return;
    b.setPointerCapture(e.pointerId);
    timer = setTimeout(() => {
      held = true;
      preview();
      fx("preview", 10);
    }, 270);
  };
  b.onpointerup = (e) => {
    if (e.pointerType === "mouse") return;
    const box = b.getBoundingClientRect();
    if (
      e.clientY < box.top ||
      e.clientY > box.bottom ||
      e.clientX < box.left ||
      e.clientX > box.right
    )
      held = true;
    clear();
  };
  b.onpointercancel = () => {
    held = true;
    clear();
  };
  b.oncontextmenu = (e) => e.preventDefault();
  b.onfocus = () => {
    if (b.matches(":focus-visible")) preview();
  };
  b.onblur = clear;
  b.onclick = (e) => {
    if (held && e.detail) {
      held = false;
      return;
    }
    clear();
    select(i);
  };
}
function speedLabel() {
  $("#speed").textContent = t("Giro|Spin") + (db.p.fast ? " ×2" : " ×1");
  $("#speed").setAttribute("aria-pressed", !!db.p.fast);
}

async function roll() {
  if(expired()) return;
  if (busy || !spin(g)) return;
  lock(true);
  save(db);
  hint("wait");
  if (practice)
    $(".tutorial span").textContent = t(
      "Tra poco potrai scegliere una delle tre righe.|Choose one of the three rows when the reels stop.",
    );
  fx("pull", 24);
  $(".lever").classList.remove("live");
  animate(
    $(".stick"),
    [0, -116, 15, -5, 0].map((a) => ({ transform: "rotateX(" + a + "deg)" })),
    db.p.fast ? 330 : 560,
  );
  await wait(db.p.reduce ? 35 : db.p.fast ? 55 : 100);
  fx(db.p.fast || db.p.reduce ? "quick" : "roll");
  await rollColumns(all(".col"), g.reels, db.p.reduce, cell, g.mode==="blitz" || db.p.fast);
  refresh();
}
async function select(i) {
  if(expired()) return;
  let d = dest();
  if (!busy && g.phase === "choose") paintBoard();
  if(practice && count()<2 && i!==1)return
  if (busy || armed || !pick(g, i)) return;
  if(practice && g.phase==="full")practice.choice=i
  online.pick(i);
  if (g.mode==="blitz" && deadline-performance.now()<=10000) g.sprint=true;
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
          245,
          j * 20,
        );
        return ghost;
      });
  await wait(db.p.reduce ? 90 : 285);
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
    line.className = dx && dy ? "line diagonal" : "line";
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
      (r.groupPoints ?? r.base - 100 * r.matches.length)
    );
  const direction =
    { 1: "Riga|Row", 3: "Colonna|Column" }[ids[1] - ids[0]] ||
    "Diagonale|Diagonal";
  return t(direction) + "  +" + (r.linePoints?.[r.matches.indexOf(ids)] ?? 100);
}
function reviewSquare(snapshot, back) {
  const r = snapshot.result || evaluate(snapshot.cells);
  const matches = [...r.matches];
  if (r.group.length) matches.push(r.group);
  if (r.collected) matches.push(r.collected);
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
        ? formula(r) + (r.perfect && !g?.mode ? t(" · +1 vita| · +1 life") : "")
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
    if(ids !== r.collected) drawMatch(ids);
    $("#detail").textContent = ids === r.collected ? t("Missione · +400|Mission · +400") : matchLabel(ids, r);
    if ($("#position"))
      $("#position").textContent = index + 1 + " / " + matches.length;
  }
  show(0);
}
async function resolveSquare() {
  lock(true);
  let skipped = false,
    finish;
  const speed = $("#speed");
  const handler = speed.onclick;
  speed.disabled = false;
  speed.textContent = t("Salta effetti|Skip effects");
  speed.removeAttribute("aria-pressed");
  speed.onclick = () => {
    skipped = true;
    all(".spark,.flying").forEach((el) => el.remove());
    all(".board .cell,.hint,#record,#lives").forEach((el) =>
      el.getAnimations().forEach((anim) => anim.cancel()),
    );
    finish?.();
  };
  const hideResult = () => {
    if (document.hidden) speed.onclick?.();
  };
  document.addEventListener("visibilitychange", hideResult);
  const delay = (ms) =>
    new Promise((resolve) => {
      if (skipped || document.hidden) return resolve();
      const timer = setTimeout(
        resolve,
        db.p.reduce ? Math.min(ms, 220) : db.p.fast ? ms * 0.55 : ms,
      );
      finish = () => {
        clearTimeout(timer);
        resolve();
      };
    });
  const unpaid = g.phase === "full";
  settle(g, activeStats());
  const previousTheme = db.progress.theme;
  const unlocked = !unpaid || practice ? [] : g.mode
    ? advanceWorld(db.progress, g.result) : earn(db.progress, g);
  trackDaily();
  g.resultCombo = g.result.combo || 1;
  g.lastSquare = { n: g.n, cells: g.rows.flat(), result: g.result };
  if (g.result.points && g.result.points === g.max) g.bestSquare = g.lastSquare;
  save(db);
  let r = g.result,
    board = $(".board"),
    cells = all(".board .cell");
  $("#record small").nextSibling.textContent = num(activeStats().record);
  if (g.mode==="blitz") {
    if(r.jackpot) jackpot(board);
    else {
      fx(r.points?"win":"loss");
      hint("+" + num(r.points));
      if(r.points) flyPoints(r.points);
    }
    const matches = new Set([...r.matches.flat(),...r.group]);
    cells.forEach((c,i)=>c.classList.toggle("hit",matches.has(i)));
    await wait(db.p.reduce ? 330 : r.jackpot ? 1150 : 660);
  } else if (!r.points) {
    hint(g.mode ? "0 pt" : "loss");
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
    await delay(680);
  } else {
    fx("win", 30);
    let matches = [...r.matches];
    if (r.group.length) matches.push(r.group);
    for (let ids of matches) {
      if (skipped) break;
      cells.forEach((c, i) => c.classList.toggle("hit", ids.includes(i)));
      const line = drawMatch(ids);
      hint(matchLabel(ids, r));
      fx(ids.length === 3 ? "line" : "group", 8);
      await delay(r.perfect ? 155 : 370);
      line.remove();
    }
    cells.forEach((el, i) =>
      el.classList.toggle(
        "hit",
        matches.some((ids) => ids.includes(i)),
      ),
    );
    if (r.mult > 1 && !skipped) {
      fx("multi");
      hint("×" + r.mult);
      animate($(".hint"), pop, 220);
      await delay(240);
    }
    if(r.collected && !skipped) {
      for(const i of r.collected) cells[i].classList.add("hit");
      hint(t("Missione completata · +400|Mission complete · +400"));
      fx("unlock",25);
      if(!db.p.reduce) burst(board,14,[pack()?.images?.[targetFor(g)] || asset(targetFor(g)===6?31:targetFor(g))]);
      await delay(720);
    }
    if(r.jackpot && !skipped){jackpot(board);await delay(850)}
    if (r.perfect && !skipped) {
      $("#lives").innerHTML = hearts();
      animate($("#lives"), pop, 560);
      hint(g.mode ? "PERFECT SQUARE" : "PERFECT SQUARE · " + t("+1 vita|+1 life"));
      fx("perfect", 90);
      cells.forEach((el, i) =>
        animate(el, [{ rotate: "0deg" }, { rotate: "360deg" }], 570, i * 50),
      );
      burst(board, 42, pack() ? pack().images : [asset(2), asset(3), asset(4), asset(5)]);
      await delay(1150);
    }
    if (!skipped && r.combo > 1) {
      hint("Combo ×" + r.combo);
      animate($(".hint"), pop, 250);
      fx("combo", 16 + r.combo * 2, 0.8 + r.combo * 0.06);
      await delay(320);
    }
    hint(formula(r));
    if (!skipped) flyPoints(r.points);
    animate($(".hint"), pop, 360);
    if (!skipped) burst(board, r.mult * 3 + (r.combo || 1) * 2);
    let begin = performance.now();
    const scoreNode = $("#score");
    function tick(now) {
      if (
        skipped ||
        g?.phase !== "result" ||
        g.result !== r ||
        !scoreNode.isConnected
      )
        return;
      let p = db.p.reduce
        ? 1
        : Math.min(1, Math.max(0, (now - begin) / (db.p.fast ? 260 : 470)));
      scoreNode.textContent = num(g.score - Math.round(r.points * (1 - p)));
      if (p < 1) requestAnimationFrame(tick);
    }
    tick(begin);
    if (r.record && !practice && !skipped) {
      $("#record").innerHTML = "<small>" + t("new") + "</small>" + num(g.score);
      animate($("#record"), pop, 580);
      burst($("#record"), 8);
      fx("record");
    }
    await delay(r.perfect ? 1100 : 810);
  }
  for (const goal of unlocked) {
    if (skipped) break;
    fx("unlock");
    hint(t("Traguardo|Goal") + " · " + t(goal));
    animate($(".hint"), pop, 360);
    await delay(850);
  }
  $("#score").textContent = num(g.score);
  if(g.mode!=="blitz") $("#lives").innerHTML = hearts();
  document.removeEventListener("visibilitychange", hideResult);
  speed.onclick = handler;
  speedLabel();
  if (expired()) return finishBlitz();
  if(practice){
    busy=false
    db.tutorial=false
    save(db)
    return compareRows()
  }
  next(g);
  if (g.date) finishDaily(db.daily);
  save(db);
  if (g.phase === "over") return over();
  if (db.progress.theme !== previousTheme || document.body.classList.contains("candy") !== candyActive()) {
    if (g.mode === "blitz") g.remaining = Math.max(0, deadline - performance.now());
    return game();
  }
  if ($(".tutorial")) $(".tutorial").remove();
  trackDaily();
  $(".tag span").textContent = squareLabel() + (g.sprint ? " · SPRINT ×2" : "");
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
      if (!armed) all(".row")[Number(event.key) - 1]?.click();
    }
  }
});
const incoming = parseInvite(location.hash.slice(1));
if(online.open()) {} else if(incoming) { friendsMenu(incoming); }
else if (g?.phase === "over") over();
else if (
  db.tutorial &&
  [db, db.daily, db.arcade].every((mode) => !mode.g && !mode.s.games)
) {
  // Mark the visit before practice so reloading never traps a new player.
  db.tutorial = false;
  save(db);
  training();
} else home();

function trackDaily() {
  if (!g.date) return;
  $("#rounds").innerHTML = range(g.limit)
    .map((i) => {
      const score = g.rounds[i];
      const state =
        score == null
          ? i + 1 === g.n
            ? "current"
            : ""
          : score
            ? "win"
            : "miss";
      return (
        '<b class="' +
        state +
        '">' +
        (score == null ? i + 1 : score ? "+" : "−") +
        "</b>"
      );
    })
    .join("");
}

// Some mobile browsers still zoom on rapid taps despite touch-action.
document.addEventListener("dblclick", (event) => event.preventDefault(), true);
let lastTap = null;
document.addEventListener(
  "touchstart",
  (event) => {
    if (event.touches.length > 1) lastTap = null;
  },
  { passive: true, capture: true },
);
document.addEventListener(
  "touchend",
  (event) => {
    if (event.touches.length || event.changedTouches.length !== 1) {
      lastTap = null;
      return;
    }
    const { clientX: x, clientY: y } = event.changedTouches[0];
    const time = event.timeStamp;
    if (
      !event.target.closest(".browse") &&
      lastTap &&
      lastTap.target === event.target &&
      time - lastTap.time < 350 &&
      Math.hypot(x - lastTap.x, y - lastTap.y) < 28 &&
      event.cancelable
    ) {
      event.preventDefault();
    }
    lastTap = { x, y, time, target: event.target };
  },
  { passive: false, capture: true },
);

const intro = document.getElementById("intro");
if (intro) {
  const dismiss = () => intro.remove();
  intro.addEventListener("animationend", (e) => {
    if (e.target === intro) dismiss();
  });
  window.addEventListener("pointerdown", dismiss, {
    once: true,
    capture: true,
  });
  window.addEventListener("keydown", dismiss, { once: true, capture: true });
  setTimeout(dismiss, 1100);
}
