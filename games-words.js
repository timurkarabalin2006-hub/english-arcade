"use strict";
/* Игры со словами и предложениями. */

game({id:"builder", name:"Собери предложение", color:"#ffb020",
  about:"Расставьте слова по порядку.",
  how:"8 предложений. Нажимайте слова в нужном порядке; нажатое слово можно вернуть.",
  play(ctx){
    const list = fresh("sent", DB.sent, 8, x => x[1]);
    let n = 0;
    const step = () => {
      if (n === list.length) return ctx.finish("Предложения закончились.");
      const [ru, en] = list[n++];
      const parts = en.split(" ");
      let order = shuffle(parts.map((_,i) => i)), chosen = [], done = false;
      const draw = () => {
        ctx.html(`<div class="row between">${ctx.scores()}<span class="mut">${n} из ${list.length}</span></div><p class="q">${esc(ru)}</p>
          <div class="slot letters">${chosen.map(i => `<button data-back="${i}">${esc(parts[i])}</button>`).join("")}</div>
          <div class="letters">${order.filter(i => !chosen.includes(i)).map(i => `<button data-add="${i}">${esc(parts[i])}</button>`).join("")}</div>
          <div class="row center" id="after"><button class="primary big" id="check" ${chosen.length === parts.length ? "" : "disabled"}>Проверить</button><button id="skip">Показать ответ</button></div>`);
        ctx.el.querySelectorAll("[data-add]").forEach(b => b.onclick = () => { chosen.push(+b.dataset.add); draw(); });
        ctx.el.querySelectorAll("[data-back]").forEach(b => b.onclick = () => { if (done) return; chosen = chosen.filter(i => i !== +b.dataset.back); draw(); });
        $("#check").onclick = () => end(chosen.map(i => parts[i]).join(" ") === en);
        $("#skip").onclick = () => end(false);
      };
      const end = ok => {
        done = true;
        if (ok) ctx.add(1); else mistake("Соберите: " + ru, en, "Порядок слов.");
        beep(ok ? "ok" : "bad");
        ctx.el.querySelectorAll("[data-add]").forEach(b => b.disabled = true);
        $("#after").innerHTML = `<p class="why"><b>${ok ? "Верно!" : "Правильный вариант:"}</b> ${esc(en)}.</p><button class="primary big" id="next">Дальше</button>`;
        $("#next").onclick = () => { ctx.next(); step(); };
      };
      draw();
    };
    step();
  }});

game({id:"pairs", name:"Найди пару", color:"#ff6b9a",
  about:"Память: слово и его перевод.",
  how:"Открывайте по две карточки. Нашли пару — очко и ещё один ход.",
  play(ctx){
    const list = fresh("pairs", words(), 8, w => w[0]);
    const cards = shuffle(list.flatMap((w,i) => [{i, text:w[0]}, {i, text:w[1]}]));
    const done = new Set();
    let open = [], moves = 0;
    const draw = () => {
      ctx.html(`<div class="row between">${ctx.scores()}<span class="mut">ходов: ${moves}</span></div>
        <div class="grid pairs">${cards.map((c,k) => `<button data-k="${k}" class="${done.has(c.i) ? "done" : open.includes(k) ? "on" : ""}">${done.has(c.i) || open.includes(k) ? esc(c.text) : k+1}</button>`).join("")}</div>`);
      ctx.el.querySelectorAll("[data-k]").forEach(b => b.onclick = () => flip(+b.dataset.k));
    };
    const flip = k => {
      if (open.length === 2 || open.includes(k) || done.has(cards[k].i)) return;
      open.push(k); beep("click"); draw();
      if (open.length < 2) return;
      moves++;
      const [a, b] = open.map(x => cards[x]);
      const match = a.i === b.i;
      ctx.after(match ? 500 : 1400, () => {
        if (match){ done.add(a.i); ctx.add(1); beep("ok"); } else ctx.next();
        open = []; draw();
        if (done.size === list.length) ctx.finish(`Все пары найдены за ${moves} ходов.`);
      });
    };
    draw();
  }});

game({id:"hangman", name:"Угадай слово", color:"#b794ff",
  about:"Открывайте слово по буквам, пока есть жизни.",
  how:"6 слов, на каждое 6 жизней. Буквы можно нажимать на клавиатуре. За слово дают столько очков, сколько осталось жизней.",
  play(ctx){
    const list = fresh("hang", words().filter(w => /^[a-z ]{4,}$/i.test(w[0])), 6, w => w[0]);
    if (!list.length) return ctx.finish("Нет подходящих слов: нужны слова из латинских букв длиной от 4.");
    let n = 0;
    const step = () => {
      if (n === list.length) return ctx.finish("Слова закончились.");
      const [en, ru, topic] = list[n++];
      const word = en.toLowerCase(), tried = new Set();
      let lives = 6, done = false;
      const draw = () => {
        const won = [...word].every(ch => ch === " " || tried.has(ch));
        if (!done && (won || !lives)){
          done = true;
          if (won) ctx.add(lives); else mistake("Слово: " + ru, en, topic);
          beep(won ? "ok" : "bad");
        }
        ctx.html(`<div class="row between">${ctx.scores()}<span class="mut">${n} из ${list.length}</span></div>
          <p class="center">${esc(topic)} · <b>${esc(ru)}</b></p><p class="lives" aria-label="Жизни: ${lives} из 6">${'<i class="on"></i>'.repeat(lives)}${"<i></i>".repeat(6-lives)}</p>
          <p class="word">${[...word].map(ch => ch === " " ? "&nbsp;&nbsp;" : done || tried.has(ch) ? ch : "_").join("")}</p>
          ${done ? `<div class="row center"><b>${won ? "Угадано!" : "Не угадали."}</b><button class="primary big" id="next">Дальше</button></div>`
            : `<div class="letters">${[..."abcdefghijklmnopqrstuvwxyz"].map(ch => `<button data-ch="${ch}" ${tried.has(ch) ? "disabled" : ""}>${ch}</button>`).join("")}</div>`}`);
        if (done) $("#next").onclick = () => { ctx.next(); step(); };
        else ctx.el.querySelectorAll("[data-ch]").forEach(b => b.onclick = () => guess(b.dataset.ch));
      };
      const guess = ch => {
        if (done || tried.has(ch)) return;
        tried.add(ch);
        if (!word.includes(ch)){ lives--; beep("bad"); } else beep("click");
        draw();
      };
      ctx.keys = e => { const ch = e.key.toLowerCase(); if (/^[a-z]$/.test(ch)) guess(ch); };
      draw();
    };
    step();
  }});

game({id:"anagram", name:"Анаграммы", color:"#4ade80",
  about:"Буквы перепутаны: восстановите слово.",
  how:"10 слов по переводу. Напечатайте слово и нажмите Enter.",
  play(ctx){
    const list = fresh("ana", words().filter(w => /^[a-z]{4,10}$/i.test(w[0])), 10, w => w[0]);
    if (!list.length) return ctx.finish("Нет подходящих слов: нужны слова из 4–10 латинских букв.");
    let n = 0;
    const step = () => {
      if (n === list.length) return ctx.finish("Слова закончились.");
      const [en, ru] = list[n++];
      let mixed = en;
      for (let i = 0; i < 10 && mixed === en; i++) mixed = shuffle([...en]).join("");
      ctx.html(`<div class="row between">${ctx.scores()}<span class="mut">${n} из ${list.length}</span></div>
        <p class="word">${esc(mixed.toUpperCase())}</p><p class="center">${esc(ru)}</p>
        <form id="form" class="row center"><input id="answer" autocomplete="off" spellcheck="false" aria-label="Ваш ответ" style="max-width:20em"><button class="primary" type="submit">Проверить</button><button type="button" id="skip">Не знаю</button></form><div id="after" class="row center"></div>`);
      $("#answer").focus();
      let done = false;
      const end = ok => {
        done = true;
        if (ok) ctx.add(1); else mistake("Слово: " + ru, en, "Анаграмма.");
        beep(ok ? "ok" : "bad");
        $("#form").hidden = true;
        $("#after").innerHTML = `<p class="why">${ok ? "Верно: " : "Это слово "}<b>${esc(en)}</b></p><button class="primary big" id="next">Дальше</button>`;
        $("#next").onclick = () => { ctx.next(); step(); };
        $("#next").focus();
      };
      $("#form").onsubmit = e => { e.preventDefault(); const v = $("#answer").value.trim().toLowerCase(); if (!done && v) end(v === en.toLowerCase()); };
      $("#skip").onclick = () => end(false);
    };
    step();
  }});

game({id:"alias", name:"Объясни слово", color:"#fb7185",
  about:"Alias: объясняйте по-английски, пока идёт время.",
  how:"Один игрок объясняет слово по-английски, не называя его, команда угадывает. 60 секунд. Угадали: +1, пропуск: −1. Клавиши: пробел — угадали, S — пропуск.",
  play(ctx){
    let round = 0;
    const rounds = ctx.teams.length * 2;
    const ready = () => {
      if (round === rounds) return ctx.finish("Все раунды сыграны.");
      ctx.turn = round % ctx.teams.length;
      ctx.html(`${ctx.scores()}<p class="huge">${esc(ctx.teams[ctx.turn].name)}</p><p class="center mut">Раунд ${round+1} из ${rounds}. Объясняющий смотрит на экран, остальные отворачиваются.</p><div class="row center"><button class="primary big" id="go">Старт</button></div>`);
      ctx.keys = null;
      $("#go").onclick = run;
    };
    const run = () => {
      const list = shuffle(words());
      let i = 0;
      ctx.html(`<div class="row between"><div id="sc">${ctx.scores()}</div><b><span id="left">60</span> с</b></div><div class="timer" id="timer"><i></i></div>
        <p class="huge" id="word" lang="en"></p><p class="center mut" id="ru"></p><div class="row center"><button class="good big" id="yes">Угадали</button><button class="danger big" id="no">Пропуск</button></div>`);
      const show = () => { const w = list[i % list.length]; $("#word").textContent = w[0]; $("#ru").textContent = w[1]; };
      const mark = d => { ctx.add(d); beep(d > 0 ? "ok" : "click"); i++; $("#sc").innerHTML = ctx.scores(); show(); };
      $("#yes").onclick = () => mark(1);
      $("#no").onclick = () => mark(-1);
      ctx.keys = e => {
        if (e.code === "Space"){ e.preventDefault(); mark(1); }
        if (e.code === "KeyS") mark(-1);
      };
      // пробел не должен повторно нажимать кнопку в фокусе
      $("#yes").onkeyup = $("#no").onkeyup = e => e.preventDefault();
      ctx.countdown(60, () => { ctx.stopTimers(); beep("win"); round++; ready(); });
      show();
    };
    ready();
  }});
