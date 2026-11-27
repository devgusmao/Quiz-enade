/* Quiz ENADE — lógica da aplicação (sem dependências) */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const L = 'ABCDE';

  // ---------- armazenamento local seguro ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('enq_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('enq_' + k, JSON.stringify(v)); } catch (e) {} },
  };

  // texto do exemplo: escapa HTML e suporta `código` e blocos ```
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function rich(s) {
    return s.split(/```[\w-]*\n?([\s\S]*?)```/).map((part, k) =>
      k % 2 ? `<pre><code>${esc(part.replace(/\n$/, ''))}</code></pre>`
            : esc(part.trim()).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\n/g, '<br>')
    ).filter(Boolean).join('');
  }
  // bloco de correção (usado no quiz e na revisão)
  function feedback(q, orig, letraCerta, letraMarcada) {
    const right = orig === q.a;
    let h = `<p class="fb-h">${right ? '✔ Correto!' : '✘ Resposta certa: ' + letraCerta}</p>`;
    if (!right) h += `<p class="fb-you"><span>Você marcou${letraMarcada ? ' ' + letraMarcada : ''}:</span> ${esc(q.o[orig])}</p>`;
    if (!right) h += `<p class="fb-you ok"><span>Correta:</span> ${esc(q.o[q.a])}</p>`;
    h += `<p class="fb-e">${esc(q.e)}</p>`;
    if (q.x) h += `<div class="ex"><p class="ex-h">💡 Exemplo</p>${rich(q.x)}</div>`;
    return h;
  }

  // id estável por questão (hash do enunciado)
  const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return 'q' + (h >>> 0).toString(36); };
  Q.forEach((q) => { q.id = hash(q.q); });

  // ---------- tema claro/escuro ----------
  const root = document.documentElement;
  function applyTheme(t) {
    if (t) root.setAttribute('data-theme', t); else root.removeAttribute('data-theme');
    const dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    $('themeBtn').textContent = dark ? '☀' : '☾';
    $('themeBtn').setAttribute('aria-label', dark ? 'Usar tema claro' : 'Usar tema escuro');
  }
  applyTheme(store.get('theme', null));
  $('themeBtn').onclick = () => {
    const cur = root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const nx = cur === 'dark' ? 'light' : 'dark';
    store.set('theme', nx); applyTheme(nx);
  };

  // ---------- filtros ----------
  const temas = [...new Set(Q.map((q) => q.t))].sort((a, b) => a.localeCompare(b, 'pt'));
  $('fTema').innerHTML = '<option value="all">Todos os temas</option>' + temas.map((t) => `<option>${t}</option>`).join('');
  const pool = () => {
    const f = $('fFonte').value, t = $('fTema').value;
    return Q.filter((q) => (f === 'all' || q.s === f) && (t === 'all' || q.t === t));
  };
  const updCount = () => { $('disp').textContent = `${pool().length} questões disponíveis com esse filtro.`; };
  ['fFonte', 'fTema'].forEach((id) => ($(id).onchange = updCount));

  // ---------- estatísticas da página inicial ----------
  function renderStats() {
    const hist = store.get('hist', []);
    const wrong = store.get('wrong', []).filter((id) => Q.some((q) => q.id === id));
    const tot = hist.reduce((s, h) => s + h.n, 0), ok = hist.reduce((s, h) => s + h.ok, 0);
    $('sResp').textContent = tot;
    $('sPct').textContent = tot ? Math.round((ok / tot) * 100) + '%' : '—';
    $('sErr').textContent = wrong.length;
    $('bNotebook').disabled = !wrong.length;
    $('bNotebook').textContent = wrong.length ? `Praticar caderno de erros (${wrong.length})` : 'Caderno de erros vazio';
  }

  // ---------- navegação entre telas ----------
  const screens = ['cfg', 'quiz', 'res', 'disc'];
  function show(id) {
    screens.forEach((s) => $(s).classList.toggle('hide', s !== id));
    $('homeStats').classList.toggle('hide', id !== 'cfg');
    window.scrollTo({ top: 0 });
  }
  function tab(w) {
    $('tQuiz').classList.toggle('on', w === 'quiz');
    $('tDisc').classList.toggle('on', w === 'disc');
    $('tQuiz').setAttribute('aria-selected', w === 'quiz');
    $('tDisc').setAttribute('aria-selected', w === 'disc');
    if (w === 'disc') show('disc');
    else if (!deck.length || done) { show('cfg'); renderStats(); }
    else show('quiz');
  }
  $('tQuiz').onclick = () => tab('quiz');
  $('tDisc').onclick = () => tab('disc');

  // ---------- quiz ----------
  let deck = [], i = 0, ans = [], prova = false, done = true, t0 = 0, timer = null;
  const shuffle = (a) => { a = [...a]; for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };

  function start(list) {
    let p = list || pool();
    if (!p.length) { alert('Nenhuma questão para esse filtro.'); return; }
    if (!list) {
      if ($('fOrdem').value === 'rand') p = shuffle(p);
      const n = +$('fQtd').value; if (n) p = p.slice(0, n);
    }
    const mix = $('cMix').checked;
    deck = p.map((q) => ({ q, perm: mix ? shuffle([0, 1, 2, 3, 4].slice(0, q.o.length)) : q.o.map((_, k) => k) }));
    prova = $('cProva').checked;
    i = 0; ans = new Array(deck.length).fill(null); done = false;
    t0 = Date.now(); clearInterval(timer);
    $('qTime').classList.toggle('hide', !$('cTimer').checked);
    if ($('cTimer').checked) { tick(); timer = setInterval(tick, 1000); }
    show('quiz'); render();
  }
  function fmt(ms) { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  function tick() { $('qTime').textContent = '⏱ ' + fmt(Date.now() - t0); }

  function render() {
    const { q, perm } = deck[i];
    $('qTema').textContent = q.t + (q.s === 'sim' ? ' · Simulado' : ' · Extra');
    $('qPos').textContent = `${i + 1}/${deck.length}`;
    $('qBar').style.width = (i / deck.length) * 100 + '%';
    $('qTxt').textContent = q.q;
    const opts = $('qOpts'); opts.innerHTML = '';
    perm.forEach((orig, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'opt';
      b.innerHTML = `<b>${L[k]}</b><span></span>`;
      b.querySelector('span').textContent = q.o[orig];
      b.onclick = () => pick(k);
      opts.appendChild(b);
    });
    $('qExp').className = 'exp hide'; $('qExp').innerHTML = '';
    $('bPrev').classList.toggle('hide', !prova);
    $('bPrev').disabled = i === 0;
    $('bNext').textContent = i === deck.length - 1 ? 'Ver resultado' : 'Próxima →';
    const chosen = ans[i];
    if (chosen !== null) { prova ? mark(chosen) : reveal(chosen); }
    else $('bNext').disabled = true;
    $('qTxt').focus({ preventScroll: true });
  }

  function mark(orig) { // modo prova: só marca a escolha
    const { perm } = deck[i];
    [...$('qOpts').children].forEach((b, k) => b.classList.toggle('sel', perm[k] === orig));
    $('bNext').disabled = false;
  }
  function reveal(orig) { // modo estudo: mostra correção
    const { q, perm } = deck[i], bs = [...$('qOpts').children];
    bs.forEach((b, k) => {
      b.disabled = true;
      if (perm[k] === q.a) b.classList.add('ok');
      else if (perm[k] === orig) b.classList.add('bad');
    });
    const right = orig === q.a;
    const ex = $('qExp');
    ex.className = 'exp ' + (right ? 'ok' : 'bad');
    ex.innerHTML = feedback(q, orig, L[perm.indexOf(q.a)], L[perm.indexOf(orig)]);
    $('bNext').disabled = false;
    if (matchMedia('(max-width:560px)').matches) ex.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function pick(k) {
    if (done) return;
    const { q, perm } = deck[i], orig = perm[k];
    if (!prova && ans[i] !== null) return;
    ans[i] = orig;
    if (prova) mark(orig); else { reveal(orig); saveWrong(q, orig === q.a); }
  }
  function saveWrong(q, right) {
    const w = new Set(store.get('wrong', []));
    right ? w.delete(q.id) : w.add(q.id);
    store.set('wrong', [...w]);
  }
  function next() { if (i < deck.length - 1) { i++; render(); } else finish(); }
  function prev() { if (i > 0) { i--; render(); } }
  $('bNext').onclick = next;
  $('bPrev').onclick = prev;
  $('bStop').onclick = () => { if (ans.some((a) => a !== null) ? confirm('Encerrar e ver o resultado das questões respondidas?') : true) finish(); };

  document.addEventListener('keydown', (e) => {
    if ($('quiz').classList.contains('hide') || e.target.tagName === 'SELECT') return;
    const key = e.key.toLowerCase();
    let k = 'abcde'.indexOf(key); if (k < 0) k = '12345'.indexOf(key);
    if (k >= 0 && k < deck[i].perm.length) pick(k);
    else if ((e.key === 'Enter' || e.key === 'ArrowRight') && !$('bNext').disabled) { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' && prova) prev();
  });

  // ---------- resultado ----------
  let lastWrong = [];
  function finish() {
    clearInterval(timer);
    const answered = deck.map((d, k) => ({ ...d, a: ans[k] })).filter((d) => d.a !== null);
    done = true;
    if (!answered.length) { show('cfg'); renderStats(); return; }
    const ok = answered.filter((d) => d.a === d.q.a).length, n = answered.length, pct = Math.round((ok / n) * 100);
    if (prova) answered.forEach((d) => saveWrong(d.q, d.a === d.q.a));
    const hist = store.get('hist', []); hist.push({ d: Date.now(), ok, n }); store.set('hist', hist.slice(-200));

    $('rRing').style.setProperty('--p', pct);
    $('rPct').textContent = pct + '%';
    $('rScore').textContent = `${ok} de ${n} acertos` + ($('cTimer').checked ? ` · ${fmt(Date.now() - t0)}` : '');
    $('rMsg').textContent = pct >= 80 ? 'Excelente! Mantenha o ritmo.' : pct >= 60 ? 'Bom! Revise os temas com menos acertos.' : 'Foque nos temas abaixo e refaça as erradas.';

    const by = {};
    answered.forEach((d) => { const b = (by[d.q.t] = by[d.q.t] || [0, 0]); b[1]++; if (d.a === d.q.a) b[0]++; });
    $('rTopics').innerHTML = Object.entries(by)
      .sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])
      .map(([t, [a, m]]) => { const p = Math.round((a / m) * 100); return `<div class="topic"><span>${t}</span><span class="small">${a}/${m} · ${p}%</span><div class="tb"><i style="width:${p}%"></i></div></div>`; })
      .join('');

    $('rReview').innerHTML = '';
    answered.forEach((d, k) => {
      const right = d.a === d.q.a, el = document.createElement('div');
      el.className = 'rv';
      el.innerHTML = `<p class="k ${right ? 'ok' : 'bad'}"></p><p class="qq"></p><div class="exp ${right ? 'ok' : 'bad'}"></div>`;
      el.querySelector('.k').textContent = `${right ? '✔' : '✘'} ${k + 1}. ${d.q.t}`;
      el.querySelector('.qq').textContent = d.q.q;
      el.querySelector('.exp').innerHTML = feedback(d.q, d.a, L[d.perm.indexOf(d.q.a)], L[d.perm.indexOf(d.a)]);
      $('rReview').appendChild(el);
    });
    $('rReviewBox').classList.add('hide');
    $('bReview').textContent = 'Revisar respostas';

    lastWrong = answered.filter((d) => d.a !== d.q.a).map((d) => d.q);
    $('bWrong').disabled = !lastWrong.length;
    show('res');
  }
  $('bWrong').onclick = () => start(shuffle(lastWrong));
  $('bNew').onclick = () => { deck = []; show('cfg'); renderStats(); updCount(); };
  $('bReview').onclick = () => {
    const h = $('rReviewBox').classList.toggle('hide');
    $('bReview').textContent = h ? 'Revisar respostas' : 'Ocultar revisão';
  };

  // ---------- botões da home ----------
  $('bStart').onclick = () => start();
  $('bNotebook').onclick = () => {
    const w = new Set(store.get('wrong', []));
    start(shuffle(Q.filter((q) => w.has(q.id))));
  };
  $('bResetStats').onclick = () => {
    if (confirm('Apagar seu histórico e caderno de erros salvos neste navegador?')) { store.set('hist', []); store.set('wrong', []); renderStats(); }
  };
  $('cProva').onchange = () => { $('provaHint').classList.toggle('hide', !$('cProva').checked); };

  $('qCount').textContent = Q.length;
  updCount(); renderStats();
})();
