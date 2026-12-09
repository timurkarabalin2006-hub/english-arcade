"use strict";
/* Общее для всех игр: меню, настройка, команды, очки, таймеры, звук, эффекты, колесо, ошибки, сохранение. */
const $ = (s, el=document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.random()*(i+1)|0; [a[i],a[j]] = [a[j],a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const wait = ms => new Promise(r => setTimeout(r, ms));
// анимации включены, пока учитель не выключит их кнопкой в шапке (системную настройку не берём: на многих ноутбуках она выключает всё)
const reduced = () => store.motion === false;

const TEAM_COLORS = ["#ff6b57","#3fa9f5","#ffc531","#3ccf91","#b48cff","#ff8fc7"];
const KEY = "english-arcade-v1";
const store = (() => {
  let d = {mode:0, names:["Тигры","Совы","Ракеты","Пингвины"], colors:[0,1,2,3], topics:[], sound:true,
           mistakes:[], own:"", stats:{}, seen:{}, lesson:{}, wheel:""};
  try{ Object.assign(d, JSON.parse(localStorage.getItem(KEY)) || {}); }catch(e){}
  return d;
})();
if (store.stats.million && store.stats.million.best > 150) delete store.stats.million;   // старые рекорды были в другой шкале
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(store)); }catch(e){} };
const teamColor = i => TEAM_COLORS[(store.colors[i] ?? i) % TEAM_COLORS.length];

/* ---------- звук и эффекты ---------- */
let audio;
const SOUNDS = {
  ok:[[660,0],[880,.08],[1320,.16]], bad:[[220,0],[150,.13]], click:[[520,0]], tick:[[1250,0]],
  pick:[[784,0],[1175,.1],[1568,.2]], win:[[523,0],[659,.12],[784,.24],[1046,.36],[784,.52],[1046,.64],[1318,.78]]
};
function tone(kind){
  if (!store.sound || !SOUNDS[kind]) return;
  try{
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
    for (const [f, d] of SOUNDS[kind]){
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d;
      const len = kind === "tick" ? .035 : .22;
      o.type = kind === "bad" ? "sawtooth" : kind === "tick" ? "square" : "triangle";
      o.frequency.value = f;
      g.gain.setValueAtTime(kind === "tick" ? .04 : .12, t);
      g.gain.exponentialRampToValueAtTime(.001, t + len);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len + .02);
    }
  }catch(e){}
}
// звук плюс видимая реакция: вспышка на верный ответ, тряска на неверный
function beep(kind){
  tone(kind);
  if (reduced()) return;
  if (kind === "ok"){ const f = document.createElement("div"); f.className = "flash"; document.body.append(f); setTimeout(() => f.remove(), 700); }
  if (kind === "bad"){ const w = $("#app > .wrap"); if (w){ w.classList.remove("shake"); void w.offsetWidth; w.classList.add("shake"); } }
}
function floatText(text, color){
  const f = document.createElement("div");
  f.className = "float"; f.textContent = text; f.style.color = color;
  document.body.append(f); setTimeout(() => f.remove(), 1300);
}
function confetti(){
  if (reduced()) return;
  const c = document.createElement("canvas"); c.className = "confetti"; document.body.append(c);
  const x = c.getContext("2d"), W = c.width = innerWidth, H = c.height = innerHeight;
  const ps = Array.from({length:200}, () => ({x:Math.random()*W, y:-20 - Math.random()*H*.6, vx:(Math.random()-.5)*4, vy:2 + Math.random()*4,
    r:Math.random()*6.3, vr:(Math.random()-.5)*.3, w:7 + Math.random()*8, h:4 + Math.random()*6, c:TEAM_COLORS[Math.random()*TEAM_COLORS.length|0]}));
  const end = performance.now() + 4000;
  const step = t => {
    x.clearRect(0, 0, W, H);
    for (const p of ps){
      p.x += p.vx; p.y += p.vy; p.vy += .04; p.r += p.vr;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w/2, -p.h/2, p.w, p.h); x.restore();
    }
    if (t < end) requestAnimationFrame(step); else c.remove();
  };
  requestAnimationFrame(step);
}

/* ---------- контент ---------- */
function ownWords(){
  return store.own.split("\n").map(l => l.split("=")).filter(p => p.length === 2 && p[0].trim() && p[1].trim())
    .map(p => [p[0].trim(), p[1].trim(), "Мои слова"]);
}
const words = () => { const own = ownWords(); return own.length >= 12 ? own : own.concat(DB.words); };
const activeTopics = () => store.topics.length ? store.topics : Object.keys(DB.topics);

// выдаёт сначала то, что давно не показывали
function fresh(kind, list, n, key){
  const used = new Set(store.seen[kind] || []);
  let pool = shuffle(list.filter(x => !used.has(key(x))));
  if (pool.length < n){ used.clear(); pool = pool.concat(shuffle(list.filter(x => !pool.includes(x)))); }
  const out = pool.slice(0, n);
  out.forEach(x => used.add(key(x)));
  store.seen[kind] = [...used]; save();
  return out;
}
// n вопросов, поровну из выбранных тем, чтобы большие темы не забивали маленькие
function questions(n, topics=activeTopics()){
  const per = Math.ceil(n / topics.length);
  const got = topics.flatMap(t => fresh("mc-"+t, DB.mc.filter(q => q.t === t), per, q => q.q));
  return pick(got, n);
}
function mistake(q, a, e){
  store.mistakes = [{q, a, e}, ...store.mistakes.filter(m => m.q !== q)].slice(0, 100);
  save();
}

/* ---------- игры ---------- */
const GAMES = [];
const game = g => GAMES.push(g);
const GROUPS = [
  {name:"Командные викторины", note:"Для всего класса на проекторе", color:"#ff6b57", ids:["jeopardy","blitz","million","ttt","race"]},
  {name:"Грамматика и чтение", note:"Ошибки, порядок слов, тексты", color:"#3fa9f5", ids:["truefalse","reading","builder"]},
  {name:"Слова", note:"Лексика по темам и свои слова учителя", color:"#3ccf91", ids:["pairs","hangman","anagram","alias"]}
];
const TEACHER_COLOR = "#ffc531";
const groupColor = id => (GROUPS.find(g => g.ids.includes(id)) || {color:TEACHER_COLOR}).color;

let current = null;          // запущенная игра: таймеры и обработчик клавиш
function stopCurrent(){
  if (!current) return;
  current.timers.forEach(id => { clearTimeout(id); clearInterval(id); });
  current = null;
}

// teams: [{name, color}]
function makeContext(g, teams){
  const ctx = {
    el:$("#app"), timers:[], keys:null,
    teams: teams.map(t => ({name:t.name, color:t.color, score:0})), turn:0,
    get solo(){ return ctx.teams.length === 1; },
    html(h){ ctx.el.innerHTML = `<div class="wrap">${h}</div>`; ctx.el.scrollTop = 0; },
    after(ms, fn){ ctx.timers.push(setTimeout(() => current === ctx && fn(), ms)); },
    // обратный отсчёт: рисует полоску в #timer, возвращает функцию остановки
    countdown(sec, onEnd){
      const end = Date.now() + sec*1000;
      const id = setInterval(() => {
        const left = Math.max(0, end - Date.now());
        const bar = $("#timer i"), num = $("#left");
        if (bar) bar.style.width = left / (sec*10) + "%";
        if (num) num.textContent = Math.ceil(left/1000);
        if (!left){ clearInterval(id); if (current === ctx) onEnd(); }
      }, 200);
      ctx.timers.push(id);
      return () => clearInterval(id);
    },
    scores(){
      return `<div class="scores">${ctx.teams.map((t,i) =>
        `<div class="score${!ctx.solo && i === ctx.turn ? " now" : ""}" style="--tc:${t.color}">${mascot(t.color)}<span>${esc(t.name)}</span><b>${t.score}</b></div>`).join("")}</div>`;
    },
    add(points, team=ctx.turn){
      ctx.teams[team].score += points;
      if (points) floatText((points > 0 ? "+" : "") + points, points > 0 ? ctx.teams[team].color : "var(--bad)");
    },
    next(){ ctx.turn = (ctx.turn + 1) % ctx.teams.length; },
    // кнопки с вариантами: onDone(верно) после выбора и разбора
    ask(box, q, onDone, o={}){
      let opts = shuffle(q.o), done = false;
      box.innerHTML = `<p class="q" lang="en">${esc(q.q)}</p>
        <div class="opts">${opts.map((x,i) => `<button class="opt" data-i="${i}"><i>${"ABCD"[i]}</i>${esc(x)}</button>`).join("")}</div>
        <div class="after"></div>`;
      const buttons = [...box.querySelectorAll(".opt")];
      const choose = i => {
        if (done || (i >= 0 && buttons[i].disabled)) return;
        done = true;
        const ok = i >= 0 && opts[i] === q.o[0];
        buttons.forEach((b,j) => { b.disabled = true; if (opts[j] === q.o[0]) b.classList.add("right"); });
        if (!ok && i >= 0) buttons[i].classList.add("wrong");
        if (!ok) mistake(q.q, q.o[0], q.e);
        beep(ok ? "ok" : "bad");
        if (o.onPick) o.onPick(ok);
        if (o.auto){ ctx.after(o.auto, () => onDone(ok)); return; }
        $(".after", box).innerHTML = `<p class="why">${esc(q.e)}</p><p class="row center"><button class="primary big" id="next">Дальше</button></p>`;
        $("#next", box).onclick = () => onDone(ok);
        $("#next", box).scrollIntoView({block:"nearest"});
      };
      buttons.forEach((b,i) => b.onclick = () => choose(i));
      ctx.keys = e => {
        const i = "1234".indexOf(e.key);
        if (i >= 0 && buttons[i]) choose(i);
      };
      return {timeout:() => choose(-1), buttons, opts};
    },
    finish(note="", best){
      stopTimers();
      ctx.keys = null;
      tone("win");
      confetti();
      const rank = ctx.teams.slice().sort((a,b) => b.score - a.score);
      const top = best === undefined ? rank[0].score : best;
      const record = store.stats[g.id] || {plays:0, best:0};
      store.stats[g.id] = {plays:record.plays + 1, best:Math.max(record.best, top)};
      // общий счёт урока: за место в командной игре 3, 2 и 1 очко
      ctx.teams.forEach(t => {
        t.place = 1 + ctx.teams.filter(o => o.score > t.score).length;
        t.lesson = ctx.solo ? 0 : Math.max(0, 4 - t.place);
        if (t.lesson){
          const L = store.lesson[t.name] || {pts:0};
          store.lesson[t.name] = {pts:L.pts + t.lesson, color:t.color};
        }
      });
      save();
      const winners = rank.filter(t => t.score === rank[0].score);
      const podium = ctx.solo
        ? `<div class="solo-score" style="--tc:${ctx.teams[0].color}"><span>Результат</span><b>${ctx.teams[0].score}</b></div>`
        : `<div class="podium">${[rank[1], rank[0], rank[2]].filter(Boolean).map(t =>
            `<div class="step p${Math.min(t.place,3)}" style="--tc:${t.color}">${mascot(t.color, "huge-m")}<span class="who">${esc(t.name)}</span><b class="pts">${t.score}</b>
              <div class="block">${t.place}</div>${t.lesson ? `<span class="lp">+${t.lesson} в счёт урока</span>` : ""}</div>`).join("")}</div>
           ${rank.length > 3 ? `<ul class="list">${rank.slice(3).map(t => `<li class="row between"><span>${t.place}. ${esc(t.name)}</span><b>${t.score}</b></li>`).join("")}</ul>` : ""}`;
      ctx.html(`<div class="wrap narrow"><div class="hero"><h1 class="grad">${ctx.solo ? "Готово!" : winners.length > 1 ? "Ничья!" : "Победа!"}</h1>
        <p>${ctx.solo ? "" : esc(winners.map(t => t.name).join(", ")) + ". "}${esc(note)}</p></div>
        ${podium}
        <div class="row center"><button class="primary big" id="again">Ещё раз</button><button class="big" id="menu">Все игры</button><button class="big" id="rev">Разбор ошибок</button></div></div>`);
      $("#again").onclick = () => launch(g, teams);
      $("#menu").onclick = () => go("home");
      $("#rev").onclick = () => go("mistakes");
    }
  };
  const stopTimers = () => { ctx.timers.forEach(id => { clearTimeout(id); clearInterval(id); }); ctx.timers = []; };
  ctx.stopTimers = stopTimers;
  return ctx;
}

function launch(g, teams){
  stopCurrent();
  $("#app").style.setProperty("--accent", groupColor(g.id));
  $("#app").dataset.game = g.id;           // своя «студия» у каждой игры в theme.css
  current = makeContext(g, teams);
  g.play(current);
}

/* ---------- модальное окно ---------- */
let modalToken = 0;
function modal(html, cls=""){
  const m = $("#modal");
  m.innerHTML = `<div class="modal-card ${cls}" role="dialog" aria-modal="true">${html}<button class="x" id="mclose" aria-label="Закрыть">×</button></div>`;
  m.hidden = false;
  $("#mclose").onclick = closeModal;
  return ++modalToken;
}
function closeModal(){ $("#modal").hidden = true; $("#modal").innerHTML = ""; modalToken++; }
const modalOpen = () => !$("#modal").hidden;

/* ---------- иконки ---------- */
const ICON = {
  jeopardy:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  blitz:'<path d="M13 2 4 14h8l-1 8 9-12h-8z"/>',
  million:'<path d="M3 21h5v-5h5v-5h5V6h3"/>',
  ttt:'<path d="M12 3v18M3 12h18"/><path d="m5 5 4 4m0-4-4 4"/><circle cx="17" cy="17" r="2.5"/>',
  race:'<path d="M5 22V3"/><path d="M5 4h12l-2.5 4.5L17 13H5"/>',
  truefalse:'<path d="m3 18 4-11 4 11M4.5 14h5"/><path d="m13.5 15.5 3 3 5-6"/>',
  reading:'<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  builder:'<rect x="3" y="5" width="7" height="5" rx="1.2"/><rect x="13" y="5" width="8" height="5" rx="1.2"/><rect x="3" y="14" width="10" height="5" rx="1.2"/><path d="M16 16.5h5"/>',
  pairs:'<rect x="3" y="7" width="11" height="14" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v12"/>',
  hangman:'<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  anagram:'<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  alias:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.3A8 8 0 1 1 21 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/>',
  mistakes:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  rules:'<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/>',
  own:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/>',
  wheel:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/>'
};
const svg = id => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[id] || ""}</svg>`;

/* ---------- маскоты команд: у каждого цвета свой зверь ----------
   d — тёмная заливка, w — белая, y — жёлтая, s — тёмный штрих. Фон-кружок в цвет команды. */
const MASCOTS = [
  // тигр
  '<path class="d" d="M7 7l8 4-5 6zM33 7l-8 4 5 6z"/><path class="s" d="M20 8v5M15 9.5l1.6 3.8M25 9.5l-1.6 3.8M5 22h4.5M5.5 26.5l4-1.5M35 22h-4.5M34.5 26.5l-4-1.5"/><circle class="d" cx="14.5" cy="19.5" r="2.4"/><circle class="d" cx="25.5" cy="19.5" r="2.4"/><ellipse class="w" cx="20" cy="27" rx="7.5" ry="5.5"/><path class="d" d="M17.2 24.2h5.6L20 27.2z"/>',
  // сова
  '<path class="d" d="M7 6l8 6-6 4zM33 6l-8 6 6 4z"/><circle class="w" cx="13.8" cy="19" r="6.2"/><circle class="w" cx="26.2" cy="19" r="6.2"/><circle class="d" cx="14.6" cy="19.6" r="3"/><circle class="d" cx="25.4" cy="19.6" r="3"/><path class="d" d="M17.6 24.5h4.8L20 29z"/><path class="s" d="M13 32q2.5 2.4 5 0M22 32q2.5 2.4 5 0"/>',
  // ракета
  '<path class="w" d="M20 5c6.5 5 7.6 13.5 5.4 22h-10.8C12.4 18.5 13.5 10 20 5z"/><circle class="d" cx="20" cy="16" r="3.4"/><path class="d" d="M14.8 22.5 9 30h6.2zM25.2 22.5 31 30h-6.2zM17 29h6l-3 6.5z"/>',
  // пингвин
  '<path class="d" d="M20 6c8.5 0 13 6.5 13 15v4c0 5-5.5 9-13 9S7 30 7 25v-4C7 12.5 11.5 6 20 6z"/><path class="w" d="M20 14c2.2-2.6 6.8-2.6 8.4 1.2 1.6 3.8.4 8.6-1.6 11.8C25 30 22.4 31 20 31s-5-1-6.8-4C11.2 23.8 10 19 11.6 15.2 13.2 11.4 17.8 11.4 20 14z"/><circle class="d" cx="16.6" cy="19.5" r="2"/><circle class="d" cx="23.4" cy="19.5" r="2"/><path class="y" d="M17.2 23h5.6L20 26.6z"/>',
  // лиса
  '<path class="d" d="M6 6l10 6-7 6zM34 6l-10 6 7 6z"/><ellipse class="w" cx="12.5" cy="27" rx="6" ry="4.5"/><ellipse class="w" cx="27.5" cy="27" rx="6" ry="4.5"/><path class="s" d="M12.5 19.5l3.5 1.6M27.5 19.5 24 21.1"/><circle class="d" cx="20" cy="29.5" r="2.4"/>',
  // лягушка
  '<circle class="w" cx="12.5" cy="12" r="5.6"/><circle class="w" cx="27.5" cy="12" r="5.6"/><circle class="d" cx="13" cy="12.5" r="2.5"/><circle class="d" cx="27" cy="12.5" r="2.5"/><path class="s" d="M10 24q10 8.5 20 0"/><circle class="d" cx="17" cy="20" r="1"/><circle class="d" cx="23" cy="20" r="1"/>'
];
const STAR = '<path class="d" d="m20 7 3.9 8 8.8 1.2-6.4 6.1 1.6 8.7-7.9-4.2-7.9 4.2 1.6-8.7-6.4-6.1 8.8-1.2z"/>';
const mascot = (color, cls="") => {
  const i = TEAM_COLORS.indexOf(color);
  return `<span class="mascot ${cls}" style="--tc:${color}" aria-hidden="true"><svg viewBox="0 0 40 40">${i < 0 ? STAR : MASCOTS[i]}</svg></span>`;
};

/* ---------- мини-превью игр на главной ---------- */
const PREVIEW = {
  jeopardy: `<span class="mini">${[100,200,300].flatMap(v => TEAM_COLORS.slice(0,5).map(c => `<i style="--k:${c}">${v}</i>`)).join("")}</span>`,
  blitz: `<span class="pv pv-blitz"><b>0:42</b><i><u></u></i><em>×4 серия</em></span>`,
  million: `<span class="pv pv-million">${[1,2,3,4,5,6,7].map(h => `<i style="--h:${h}" class="${h<5?"passed":h===5?"now":""}"></i>`).join("")}</span>`,
  ttt: `<span class="pv pv-ttt">${["X","","O","","X","O","","","X"].map(c => `<i class="${c==="X"?"px":c==="O"?"po":""}">${c}</i>`).join("")}</span>`,
  race: `<span class="pv pv-race">${[70,45,20].map((p,i) => `<i style="--p:${p}%;--tc:${TEAM_COLORS[i]}"><b></b></i>`).join("")}</span>`,
  truefalse: `<span class="pv pv-tf" lang="en">She <s>don't</s> <ins>doesn't</ins> like tea.</span>`,
  reading: `<span class="pv pv-read"><i></i><i></i><i></i><i class="hl"></i><i></i></span>`,
  builder: `<span class="pv pv-build" lang="en"><i>I</i><i>have</i><i>never</i><i class="ghost">been</i></span>`,
  pairs: `<span class="pv pv-pairs"><i></i><i class="up">cat</i><i></i><i class="up">кот</i><i></i><i></i><i></i><i></i></span>`,
  hangman: `<span class="pv pv-hang" lang="en"><b>A P P _ E</b><em>♥♥♥♡</em></span>`,
  anagram: `<span class="pv pv-ana" lang="en">${[..."RWAET"].map(c => `<i>${c}</i>`).join("")}</span>`,
  alias: `<span class="pv pv-alias" lang="en">“It's a thing you…”</span>`
};
const TAGS = {jeopardy:["1–4 команды","25 клеток","Удвоения"], blitz:["1–4 команды","60 секунд"], million:["Весь класс","Подсказки"], ttt:["2 команды"],
  race:["1–4 команды"], truefalse:["12 предложений"], reading:["Тексты B2"], builder:["8 предложений"],
  pairs:["8 пар"], hangman:["6 слов"], anagram:["10 слов"], alias:["60 секунд","Говорение"]};

/* ---------- главная ---------- */
function home(){
  const plays = Object.values(store.stats).reduce((s,x) => s + x.plays, 0);
  const own = ownWords().length;
  let n = 0;
  const gameCard = (g, color) => `<button class="game${g.id === "jeopardy" ? " feature" : ""}" data-go="${g.id}" style="--c:${color};--i:${n++}">
      <span class="pvbox" aria-hidden="true">${PREVIEW[g.id] || ""}</span>
      <span class="g-body"><b>${g.name}</b><span class="g-about">${g.about}</span>
      <span class="g-meta">${(TAGS[g.id] || []).join(" · ")}${store.stats[g.id] ? ` · <em>рекорд ${store.stats[g.id].best}</em>` : ""}</span></span></button>`;
  const card = (id, name, about) => `<button class="tool-card" data-go="${id}"><span class="ico">${svg(id)}</span><span class="g-body"><b>${name}</b><span class="g-about">${about}</span></span></button>`;
  const played = Object.entries(store.lesson).sort((a,b) => b[1].pts - a[1].pts);
  // до первой командной игры показываем команды из настроек с нулём
  const lesson = played.length ? played : store.names.slice(0, Math.max(2, store.mode || 4)).map((n,i) => [n, {pts:0, color:teamColor(i)}]);
  const lead = Math.max(1, lesson[0][1].pts);
  $("#app").style.removeProperty("--accent");
  delete $("#app").dataset.game; $("#app").dataset.page = "home";
  $("#app").innerHTML = `<div class="wrap">
    <section class="top">
      <div class="intro">
        <div class="marquee"><div><h1 class="title">English Arcade</h1><span class="sub">игры для урока английского · B1–B2</span></div></div>
        <p class="lead">Разделите класс на команды и играйте на проекторе. Очки команд копятся весь урок${plays ? `, сыграно партий: ${plays}` : ""}.</p>
        <div class="row cta">
          <button class="primary big" id="random">${svg("dice")}Случайная игра</button>
          <button class="big" id="wheelBtn">${svg("wheel")}Кто отвечает?</button>
        </div>
      </div>
      <aside class="lesson">
        <div class="row between"><h2>Счёт урока</h2>${played.length ? `<button class="small" id="lreset">Новый урок</button>` : ""}</div>
        <ol class="lesson-teams">${lesson.map(([name,L],i) => `<li style="--tc:${L.color};--w:${Math.max(6, L.pts / lead * 100)}%">${mascot(L.color)}<b>${esc(name)}</b><strong>${L.pts}</strong><i></i></li>`).join("")}</ol>
        <p class="mut small">${played.length ? "" : "Пока у всех ноль. "}За командную игру: 1 место — 3 очка, 2-е — 2, 3-е — 1.</p>
      </aside>
    </section>
    ${GROUPS.map(gr => `<section class="group" style="--c:${gr.color}"><div class="group-head"><h2>${gr.name}</h2><p>${gr.note}</p></div>
      <div class="games${gr.ids.includes("jeopardy") ? " has-feature" : ""}">${gr.ids.map(id => GAMES.find(g => g.id === id)).filter(Boolean).map(g => gameCard(g, gr.color)).join("")}</div></section>`).join("")}
    <section class="group teacher"><div class="group-head"><h2>Для учителя</h2></div>
      <div class="tools">
        ${card("mistakes", "Мои ошибки", store.mistakes.length ? `Сохранено: ${store.mistakes.length}` : "Ошибки из всех игр")}
        ${card("rules", "Правила и мини-уроки", "Conditionals, phrasal verbs, idioms")}
        ${card("own", "Свои слова", own ? `Добавлено: ${own}` : "Лексика вашего урока")}
      </div></section></div>`;
  tilt();
  $("#random").onclick = roulette;
  $("#wheelBtn").onclick = openWheel;
  const lr = $("#lreset");
  if (lr) lr.onclick = () => {
    if (!lr.dataset.sure){ lr.dataset.sure = 1; lr.textContent = "Обнулить счёт?"; return; }
    store.lesson = {}; save(); home();
  };
}

// наклон карточки за курсором и пятно света
function tilt(){
  document.querySelectorAll(".game").forEach(el => {
    el.onpointermove = e => {
      if (reduced() || e.pointerType === "touch") return;
      const r = el.getBoundingClientRect(), px = (e.clientX - r.left)/r.width - .5, py = (e.clientY - r.top)/r.height - .5;
      const k = el.classList.contains("feature") ? 7 : 12;
      el.style.setProperty("--ry", px*k + "deg"); el.style.setProperty("--rx", -py*k + "deg");
      el.style.setProperty("--mx", (px + .5)*100 + "%"); el.style.setProperty("--my", (py + .5)*100 + "%");
    };
    el.onpointerleave = () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); };
  });
}

// «Случайная игра»: барабан крутится, замедляется и останавливается на игре
async function roulette(){
  const list = GAMES.filter(g => GROUPS.some(gr => gr.ids.includes(g.id)));
  const target = Math.random()*list.length|0;
  let i = Math.random()*list.length|0;
  const steps = 26 +((target - i - 26) % list.length + list.length) % list.length;
  const token = modal(`<p class="kicker">Случайная игра</p><div class="slot-machine"><div class="reel" id="reel"></div></div><p class="mut" id="rnote">Крутим барабан…</p>`, "roulette");
  const show = (g, final) => {
    $("#reel").innerHTML = `<div class="reel-item${final ? " final" : ""}" style="--ic:${g.color}"><span class="ico">${svg(g.id)}</span><b>${g.name}</b></div>`;
  };
  let delay = 45;
  for (let k = 0; k < steps; k++){
    if (token !== modalToken) return;
    i = (i + 1) % list.length;
    show(list[i]);
    tone("tick");
    await wait(delay);
    delay = Math.min(delay * 1.1, 380);
  }
  if (token !== modalToken) return;
  const g = list[target];
  show(g, true);
  tone("pick");
  $("#rnote").innerHTML = `<button class="primary big" id="rgo">Играть: ${g.name}</button>`;
  $("#rgo").onclick = () => { closeModal(); go(g.id); };
  $("#rgo").focus();
}

/* ---------- колесо: кто отвечает ---------- */
function wheelNames(){
  const own = store.wheel.split("\n").map(s => s.trim()).filter(Boolean);
  if (own.length >= 2) return own.map((n,i) => ({name:n, color:TEAM_COLORS[i % TEAM_COLORS.length]}));
  if (current && !current.solo) return current.teams.map(t => ({name:t.name, color:t.color}));
  return store.names.slice(0, Math.max(2, store.mode)).map((n,i) => ({name:n, color:teamColor(i)}));
}
function openWheel(){
  let rot = 0, spinning = false;
  const token = modal(`<h2>Кто отвечает?</h2>
    <div class="wheel-box"><span class="pointer" aria-hidden="true"></span><div id="wsvg"></div></div>
    <p class="wres" id="wres" aria-live="polite">&nbsp;</p>
    <div class="row center"><button class="primary big" id="spin">Крутить колесо</button></div>
    <details><summary>Свои имена: по одному в строке</summary><textarea id="wnames" rows="5" placeholder="Аня&#10;Борис&#10;Вика">${esc(store.wheel)}</textarea>
    <p class="mut small">Если имён меньше двух, на колесе команды.</p></details>`, "wheel-card");
  const draw = () => {
    const names = wheelNames(), n = names.length, s = 360/n, R = 100;
    const pt = a => [(R*Math.sin(a*Math.PI/180)).toFixed(2), (-R*Math.cos(a*Math.PI/180)).toFixed(2)];
    const fs = Math.max(7, Math.min(13, 70/n + 4));
    $("#wsvg").innerHTML = `<svg class="wheel" viewBox="-106 -106 212 212" role="img" aria-label="Колесо с именами">
      <g id="wg" style="transform:rotate(${rot}deg)">${names.map((t,i) => {
        const [x1,y1] = pt(i*s), [x2,y2] = pt((i+1)*s), label = t.name.length > 14 ? t.name.slice(0,13) + "…" : t.name;
        return `<path d="M0 0L${x1} ${y1}A${R} ${R} 0 ${s > 180 ? 1 : 0} 1 ${x2} ${y2}Z" fill="${t.color}"/>
          <text transform="rotate(${i*s + s/2 - 90})" x="92" text-anchor="end" dominant-baseline="middle" font-size="${fs}">${esc(label)}</text>`;
      }).join("")}</g><circle r="16" class="hub"/></svg>`;
    return names;
  };
  draw();
  $("#wnames").oninput = e => { store.wheel = e.target.value; save(); if (!spinning) draw(); };
  $("#spin").onclick = async () => {
    if (spinning) return;
    spinning = true; $("#spin").disabled = true; $("#wres").innerHTML = "&nbsp;";
    const names = draw(), n = names.length, s = 360/n, target = Math.random()*n|0;
    const w = target*s + s*(.15 + Math.random()*.7);          // угол на колесе, который окажется под стрелкой
    const from = rot, wg = $("#wg"), dur = 4600;
    rot = rot - (rot % 360) + 360*6 + (360 - w);
    // колесо крутится всегда, даже при «Анимации: выкл»: в этом весь смысл кнопки
    wg.style.transform = `rotate(${rot}deg)`;
    wg.animate([{transform:`rotate(${from}deg)`}, {transform:`rotate(${rot}deg)`}], {duration:dur, easing:"cubic-bezier(.12,.72,.14,1)"});
    // щелчки чаще в начале, реже к концу
    let t = 0, gap = 40;
    while (t < dur - 200){ await wait(gap); if (token !== modalToken) return; tone("tick"); t += gap; gap *= 1.06; }
    await wait(Math.max(0, dur - t));
    if (token !== modalToken) return;
    tone("pick");
    $("#wres").innerHTML = `<b style="color:${names[target].color}">${esc(names[target].name)}</b>`;
    spinning = false; $("#spin").disabled = false; $("#spin").textContent = "Ещё раз";
  };
}

/* ---------- настройка игры ---------- */
function setup(g){
  const modes = [[0,"Без команд"],[2,"2 команды"],[3,"3 команды"],[4,"4 команды"]].filter(([n]) => !g.teams || g.teams.includes(n));
  let mode = modes.some(m => m[0] === store.mode) ? store.mode : modes[0][0];
  $("#app").style.setProperty("--accent", groupColor(g.id));
  const draw = () => {
    $("#app").innerHTML = `<div class="wrap narrow">
      <div class="hero"><span class="ico big-ico" style="--ic:${g.color}">${svg(g.id)}</span><h1>${g.name}</h1><p>${g.how}</p></div>
      <div class="box"><b>Кто играет</b><div class="chips">${modes.map(([n,t]) => `<button data-mode="${n}" class="${n===mode?"on":""}">${t}</button>`).join("")}</div>
        ${mode ? `<div class="names">${store.names.slice(0,mode).map((n,i) => `<div class="team-in" style="--tc:${teamColor(i)}">
          <button class="swatch" data-color="${i}" aria-label="Сменить цвет и маскота команды ${i+1}" title="Сменить цвет">${mascot(teamColor(i))}</button>
          <input id="team${i}" data-name="${i}" maxlength="20" aria-label="Название команды ${i+1}" value="${esc(n)}"></div>`).join("")}</div>
          <p class="mut small">Нажмите на цветной кружок, чтобы сменить цвет команды.</p>` : ""}</div>
      ${g.topics ? `<div class="box"><b>Темы вопросов</b><div class="chips">
        <button data-topic="" class="${store.topics.length?"":"on"}">Все сразу</button>
        ${Object.entries(DB.topics).map(([k,v]) => `<button data-topic="${k}" class="${store.topics.includes(k)?"on":""}">${v} · ${DB.mc.filter(q=>q.t===k).length}</button>`).join("")}</div></div>` : ""}
      <div class="row center sticky-go"><button class="primary big" id="start">Играть</button></div></div>`;
    $("#app").querySelectorAll("[data-mode]").forEach(b => b.onclick = () => { mode = +b.dataset.mode; tone("click"); draw(); });
    $("#app").querySelectorAll("[data-color]").forEach(b => b.onclick = () => {
      const i = +b.dataset.color;
      store.colors[i] = ((store.colors[i] ?? i) + 1) % TEAM_COLORS.length; save(); tone("click"); draw();
    });
    $("#app").querySelectorAll("[data-topic]").forEach(b => b.onclick = () => {
      const t = b.dataset.topic;
      store.topics = !t ? [] : store.topics.includes(t) ? store.topics.filter(x => x !== t) : store.topics.concat(t);
      save(); draw();
    });
    $("#app").querySelectorAll("[data-name]").forEach(i => i.oninput = () => { store.names[+i.dataset.name] = i.value; save(); });
    $("#start").onclick = () => {
      store.mode = mode; save(); tone("pick");
      launch(g, mode ? store.names.slice(0,mode).map((n,i) => ({name:n.trim() || "Команда "+(i+1), color:teamColor(i)}))
                     : [{name:"Класс", color:groupColor(g.id)}]);
    };
  };
  draw();
}

/* ---------- страницы учителя ---------- */
const pages = {
  mistakes(){
    $("#app").innerHTML = `<div class="wrap narrow"><div class="hero"><h1>Мои ошибки</h1><p>Всё, на чём ошибались в играх.</p></div>
      ${store.mistakes.length ? `<div class="row center"><button class="primary big" id="train">Потренировать</button><button id="clear">Очистить список</button></div>
      <ul class="list">${store.mistakes.map(m => `<li><span lang="en">${esc(m.q)}</span><br><b>${esc(m.a)}</b><br><span class="mut">${esc(m.e)}</span></li>`).join("")}</ul>`
      : `<p class="center">Ошибок пока нет.</p>`}</div>`;
    if (!store.mistakes.length) return;
    $("#clear").onclick = e => {
      const b = e.currentTarget;
      if (!b.dataset.sure){ b.dataset.sure = 1; b.textContent = "Точно очистить?"; return; }
      store.mistakes = []; save(); pages.mistakes();
    };
    $("#train").onclick = () => {
      const g = {id:"review", name:"Работа над ошибками", play(ctx){
        const list = pick(store.mistakes, 15); let n = 0;
        const step = () => {
          if (n === list.length) return ctx.finish("Верные ответы убраны из списка ошибок.");
          const m = list[n++];
          const near = DB.mc.find(q => q.q === m.q);
          const q = near || {q:m.q, e:m.e, o:[m.a, ...pick([...new Set(store.mistakes.map(x => x.a).concat(DB.mc.slice(0,80).map(x => x.o[0])))].filter(a => a !== m.a), 3)]};
          ctx.html(`<div class="row between">${ctx.scores()}<span class="mut">${n} из ${list.length}</span></div><div id="qbox" class="wrap"></div>`);
          ctx.ask($("#qbox"), q, ok => { if (ok){ ctx.add(1); store.mistakes = store.mistakes.filter(x => x.q !== m.q); save(); } step(); });
        };
        step();
      }};
      launch(g, [{name:"Верно", color:TEACHER_COLOR}]);
    };
  },
  rules(){
    $("#app").innerHTML = `<div class="wrap narrow"><div class="hero"><h1>Правила и мини-уроки</h1></div>
      ${Object.entries(DB.lessons).map(([k,list]) => `<details class="box"><summary><b>${DB.topics[k]}</b></summary><ul class="list">${list.map(([t,x]) => `<li><b>${t}</b><br>${x}</li>`).join("")}</ul></details>`).join("")}
      <details class="box"><summary><b>Irregular verbs · ${DB.irr.length}</b></summary><ul class="list">${DB.irr.map(r => `<li>${r[0]} — ${r[1]} — ${r[2]} <span class="mut">${r[3]}</span></li>`).join("")}</ul></details>
      <details class="box"><summary><b>Phrasal verbs · ${DB.phr.length}</b></summary><ul class="list">${DB.phr.map(r => `<li><b>${r[0]}</b> — ${r[1]}</li>`).join("")}</ul></details>
      <details class="box"><summary><b>Idioms · ${DB.idioms.length}</b></summary><ul class="list">${DB.idioms.map(r => `<li><b>${r[0]}</b> — ${r[1]}<br><span class="mut">${r[2]}</span></li>`).join("")}</ul></details></div>`;
  },
  own(){
    $("#app").innerHTML = `<div class="wrap narrow"><div class="hero"><h1>Свои слова</h1><p>По одной паре в строке: слово = перевод. Если слов 12 или больше, игры со словами берут только их.</p></div>
      <textarea id="own" rows="12" placeholder="cucumber = огурец">${esc(store.own)}</textarea><p class="center mut" id="count"></p></div>`;
    const count = () => $("#count").textContent = "Распознано пар: " + ownWords().length;
    $("#own").oninput = e => { store.own = e.target.value; save(); count(); };
    count();
  }
};

function go(where){ if (location.hash === "#" + where) route(); else location.hash = where; }
function route(){
  stopCurrent();
  if (modalOpen()) closeModal();
  const id = location.hash.slice(1) || "home";
  const g = GAMES.find(x => x.id === id);
  $("#title").textContent = g ? g.name : "";
  $("#app").style.setProperty("--accent", g ? groupColor(id) : TEACHER_COLOR);
  delete $("#app").dataset.game;
  $("#app").dataset.page = g ? "setup" : pages[id] ? id : "home";
  if (g) setup(g); else if (pages[id]) pages[id](); else home();
  $("#app").scrollTop = 0;
}

addEventListener("DOMContentLoaded", () => {
  const motion = () => {
    $("#motion").textContent = reduced() ? "Анимации: выкл" : "Анимации: вкл";
    document.documentElement.dataset.motion = reduced() ? "off" : "on";
  };
  $("#motion").onclick = () => { store.motion = reduced(); save(); motion(); };
  motion();
  const sound = () => $("#sound").textContent = store.sound ? "Звук: вкл" : "Звук: выкл";
  $("#sound").onclick = () => { store.sound = !store.sound; save(); sound(); tone("click"); };
  $("#full").onclick = () => {
    try{ (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); }catch(e){}
  };
  $("#wheelTop").onclick = openWheel;
  $("#home").onclick = () => go("home");
  $("#modal").onclick = e => { if (e.target.id === "modal") closeModal(); };
  document.addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) go(b.dataset.go); });
  addEventListener("hashchange", route);
  addEventListener("keydown", e => {
    if (modalOpen()){ if (e.key === "Escape") closeModal(); return; }
    if (e.repeat || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (current && current.keys) current.keys(e);
  });
  sound();
  route();
});
