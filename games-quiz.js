"use strict";
/* Игры на вопросах с вариантами. */

game({id:"jeopardy", name:"Квиз-доска", color:"#ffcc33", topics:true,
  about:"Доска 5×5, цены 100–500, две клетки с удвоением.",
  how:"Выбирайте клетку по очереди. Две случайные клетки стоят вдвое дороже. Если выбрано меньше пяти тем, остальные добавятся случайно.",
  play(ctx){
    const all = Object.keys(DB.topics);
    const chosen = activeTopics();
    const cats = pick(chosen, 5).concat(pick(all.filter(t => !chosen.includes(t)), Math.max(0, 5 - chosen.length)));
    const board = cats.map(t => fresh("mc-"+t, DB.mc.filter(q => q.t === t), 5, q => q.q));
    const doubles = new Set(pick([...Array(25).keys()], 2));
    const used = new Set();
    const draw = () => {
      if (used.size === 25) return ctx.finish("Все 25 клеток сыграны.");
      let h = cats.map(t => `<div class="head">${DB.topics[t]}</div>`).join("");
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++){
        const i = r*5 + c;
        h += `<button data-i="${i}" ${used.has(i) ? "disabled" : ""}>${used.has(i) ? "—" : (r+1)*100}</button>`;
      }
      ctx.html(`<div class="row between">${ctx.scores()}<button id="end">Закончить</button></div><div class="grid jeo">${h}</div>`);
      ctx.keys = null;
      $("#end").onclick = () => ctx.finish("Игра закончена досрочно.");
      ctx.el.querySelectorAll("[data-i]").forEach(b => b.onclick = () => open(+b.dataset.i));
    };
    const open = i => {
      beep("click");
      const r = i/5|0, c = i%5, value = (r+1)*100*(doubles.has(i) ? 2 : 1);
      ctx.html(`<div class="row between">${ctx.scores()}<b>${DB.topics[cats[c]]} · ${value}${doubles.has(i) ? " · УДВОЕНИЕ!" : ""}</b></div><div id="qbox" class="wrap"></div>`);
      ctx.ask($("#qbox"), board[c][r], ok => { if (ok) ctx.add(value); used.add(i); ctx.next(); draw(); });
    };
    draw();
  }});

game({id:"blitz", name:"Блиц", color:"#ff7a45", topics:true,
  about:"60 секунд на команду. Серия верных ответов даёт больше очков.",
  how:"Каждая команда по очереди отвечает 60 секунд. Верный ответ: 10 очков плюс 2 за каждый предыдущий подряд. Клавиши 1–4.",
  play(ctx){
    let team = 0;
    const ready = () => {
      ctx.turn = team;
      ctx.html(`${ctx.scores()}<p class="huge">${esc(ctx.teams[team].name)}</p><div class="row center"><button class="primary big" id="go">Старт 60 секунд</button></div>`);
      ctx.keys = null;
      $("#go").onclick = run;
    };
    const run = () => {
      let list = questions(60), n = 0, streak = 0, over = false;
      ctx.html(`<div class="row between"><div id="sc">${ctx.scores()}</div><b><span id="left">60</span> с · серия <span id="streak">0</span></b></div><div class="timer" id="timer"><i></i></div><div id="qbox" class="wrap"></div>`);
      const step = () => {
        if (over) return;
        if (n === list.length){ list = list.concat(questions(60)); }
        ctx.ask($("#qbox"), list[n++], step, {auto:700, onPick:ok => {
          if (ok){ ctx.add(10 + 2*streak); streak++; } else streak = 0;
          $("#sc").innerHTML = ctx.scores(); $("#streak").textContent = streak;
        }});
      };
      ctx.countdown(60, () => {
        over = true; ctx.stopTimers(); team++;
        if (team === ctx.teams.length) ctx.finish("Время вышло."); else ready();
      });
      step();
    };
    ready();
  }});

game({id:"million", name:"Лестница", color:"#7aa2ff", topics:true, teams:[0],
  about:"15 ступеней, две площадки и три подсказки.",
  how:"Класс поднимается вместе: каждый верный ответ — ступень вверх. Ошибка сбрасывает на последнюю пройденную площадку (5 или 10 ступень). Подсказки: убрать два, другой вопрос, вторая попытка.",
  play(ctx){
    const money = Array.from({length:15}, (_,i) => (i+1)*10);   // очки за ступень
    const list = questions(16);
    const spare = list.pop();
    let n = 0, used = {half:false, swap:false, shield:false}, shield = false;
    const safe = () => n >= 10 ? money[9] : n >= 5 ? money[4] : 0;
    const step = () => {
      let q = list[n];
      ctx.html(`<div class="ladder" aria-label="Ступень ${n+1} из 15">${money.map((m,i) => `<span style="--h:${i+1}" class="${i<n?"passed":i===n?"now":""} ${i===4||i===9?"safe":""}">${i+1}</span>`).join("")}</div>
        <div class="row center"><button id="half">Убрать два</button><button id="swap">Другой вопрос</button><button id="shield">Вторая попытка</button><button id="take">Остановиться · ${n ? money[n-1] : 0} очков</button></div>
        <div id="qbox" class="wrap"></div>`);
      for (const k in used) $("#"+k).disabled = used[k];
      let view;
      const show = () => {
        view = ctx.ask($("#qbox"), q, ok => {
          if (!ok){ ctx.teams[0].score = safe(); return ctx.finish("Ошибка. Остаются очки последней площадки.", safe()); }
          n++; shield = false;
          ctx.teams[0].score = money[n-1];
          if (n === 15) return ctx.finish("Вершина взята!");
          step();
        });
        if (shield) arm();
      };
      // «право на ошибку»: первый неверный вариант просто выбывает
      const arm = () => {
        view.buttons.forEach((b,i) => {
          const click = b.onclick;
          b.onclick = () => {
            if (shield && view.opts[i] !== q.o[0]){ shield = false; b.disabled = true; b.classList.add("wrong"); beep("bad"); return; }
            click();
          };
        });
        ctx.keys = e => { const i = "1234".indexOf(e.key); if (i >= 0 && !view.buttons[i].disabled) view.buttons[i].onclick(); };
      };
      $("#half").onclick = e => {
        used.half = true; e.target.disabled = true;
        pick(view.opts.map((o,i) => i).filter(i => view.opts[i] !== q.o[0] && !view.buttons[i].disabled), 2)
          .forEach(i => { view.buttons[i].disabled = true; });
      };
      $("#swap").onclick = e => { used.swap = true; e.target.disabled = true; q = spare; show(); };
      $("#shield").onclick = e => {
        used.shield = true; e.target.disabled = true; shield = true;
        arm();
      };
      $("#take").onclick = () => ctx.finish("Остановились вовремя.");
      show();
    };
    step();
  }});

game({id:"ttt", name:"Крестики-нолики", color:"#41d6b5", topics:true, teams:[2],
  about:"Клетка достаётся команде только за верный ответ.",
  how:"Две команды по очереди выбирают клетку и отвечают. Верно — ставится знак. Нужно три в ряд.",
  play(ctx){
    const marks = ["", ""], cell = Array(9).fill(null);
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const draw = () => {
      const line = lines.find(l => cell[l[0]] !== null && cell[l[0]] === cell[l[1]] && cell[l[1]] === cell[l[2]]);
      if (line){ ctx.add(1, cell[line[0]]); return ctx.finish("Три в ряд!"); }
      if (cell.every(c => c !== null)){
        const count = t => cell.filter(c => c === t).length;
        ctx.add(count(0), 0); ctx.add(count(1), 1);
        return ctx.finish("Поле заполнено: побеждает тот, у кого больше клеток.");
      }
      ctx.html(`${ctx.scores()}<p class="center mut">${esc(ctx.teams[0].name)} — X, ${esc(ctx.teams[1].name)} — O</p>
        <div class="grid ttt">${cell.map((c,i) => `<button data-i="${i}" ${c !== null ? `disabled style="--tc:${ctx.teams[c].color}"` : ""}>${c === null ? i+1 : "XO"[c]}</button>`).join("")}</div>`);
      ctx.keys = null;
      ctx.el.querySelectorAll("[data-i]").forEach(b => b.onclick = () => {
        ctx.html(`${ctx.scores()}<div id="qbox" class="wrap"></div>`);
        ctx.ask($("#qbox"), questions(1, pick(activeTopics(), 1))[0], ok => { if (ok) cell[+b.dataset.i] = ctx.turn; ctx.next(); draw(); });
      });
    };
    draw();
  }});

game({id:"race", name:"Гонка", color:"#e879f9", topics:true,
  about:"Кто первым доберётся до финиша. На пути ускорения и ямы.",
  how:"Команды отвечают по очереди. Верный ответ продвигает на 1–3 шага. Иногда выпадает ускорение (+2) или яма (−1). Финиш на 12 шаге.",
  play(ctx){
    const GOAL = 12, colors = ["#3b55e6","#13844a","#c2410c","#7c3aed"];
    let note = "";
    const draw = () => {
      ctx.html(`<div class="track">${ctx.teams.map((t,i) => `<div class="lane" style="--c:${t.color}"><span style="left:${12 + 88*Math.min(t.score,GOAL)/GOAL}%">${mascot(t.color)}${esc(t.name)} · ${t.score}</span></div>`).join("")}</div>
        <p class="center"><b>${ctx.solo ? "Класс" : esc(ctx.teams[ctx.turn].name)}</b> <span class="mut">${esc(note)}</span></p><div id="qbox" class="wrap"></div>`);
      ctx.ask($("#qbox"), questions(1, pick(activeTopics(), 1))[0], ok => {
        note = "";
        if (ok){
          let step = 1 + (Math.random()*3|0);
          const luck = Math.random();
          if (luck < .15){ step += 2; note = "Прошлый ход: ускорение +2!"; }
          else if (luck < .25){ step -= 1; note = "Прошлый ход: яма −1."; }
          else note = "Прошлый ход: +" + step;
          ctx.add(step);
          if (ctx.teams[ctx.turn].score >= GOAL) return ctx.finish("Финиш!");
        }
        ctx.next(); draw();
      });
    };
    draw();
  }});

game({id:"truefalse", name:"Верно или с ошибкой", color:"#8be04e",
  about:"Есть ли ошибка в предложении? Решайте быстро.",
  how:"12 предложений. Решите, правильное оно или с ошибкой. Клавиши: 1 — правильно, 2 — есть ошибка.",
  play(ctx){
    const list = fresh("err", DB.err, 12, x => x.ok);
    let n = 0;
    const step = () => {
      if (n === list.length) return ctx.finish("Предложения закончились.");
      const item = list[n++], right = Math.random() < .5;
      const text = right ? item.ok : pick(item.bad, 1)[0];
      let done = false;
      ctx.html(`<div class="row between">${ctx.scores()}<span class="mut">${n} из ${list.length}</span></div><p class="q" lang="en">${esc(text)}</p>
        <div class="row center"><button class="good big" id="yes">Правильно</button><button class="danger big" id="no">Есть ошибка</button></div><div id="after"></div>`);
      const choose = saidRight => {
        if (done) return;
        done = true;
        const ok = saidRight === right;
        if (ok) ctx.add(1); else mistake(text + " — есть ли ошибка?", right ? "Правильно" : item.ok, item.e);
        beep(ok ? "ok" : "bad");
        $("#yes").disabled = $("#no").disabled = true;
        $("#after").innerHTML = `<p class="why"><b>${ok ? "Верно!" : "Неверно."}</b> ${right ? "Предложение правильное." : "Правильно так: " + esc(item.ok)}<br>${esc(item.e)}</p><p class="row center"><button class="primary big" id="next">Дальше</button></p>`;
        $("#next").onclick = () => { ctx.next(); step(); };
      };
      $("#yes").onclick = () => choose(true);
      $("#no").onclick = () => choose(false);
      ctx.keys = e => { if (e.key === "1") choose(true); if (e.key === "2") choose(false); };
    };
    step();
  }});

game({id:"reading", name:"Чтение", color:"#5ec8f2",
  about:"Короткий текст и три вопроса к нему.",
  how:"Прочитайте текст и ответьте на вопросы. Каждая команда получает свой текст.",
  play(ctx){
    const texts = fresh("read", DB.read, ctx.teams.length, x => x.text.slice(0,40));
    let t = 0, n = 0;
    const step = () => {
      if (n === texts[t].q.length){ n = 0; t++; ctx.next(); }
      if (t === texts.length) return ctx.finish("Все тексты прочитаны.");
      const item = texts[t].q[n++];
      ctx.html(`${ctx.scores()}<div class="box" lang="en">${esc(texts[t].text)}</div><div id="qbox" class="wrap"></div>`);
      ctx.ask($("#qbox"), {q:item.q, o:item.o, e:"Ответ есть в тексте."}, ok => { if (ok) ctx.add(1); step(); });
    };
    step();
  }});
