/* ============================================================
   Prelims PYQ Quiz — application
   Data: window.QUIZ_META (subjects, topics, years)
         window.QUIZ_DATA ([year, subjectIdx, topicIdx, question, options, answer])
   subjectIdx === -1 means the question comes from a full paper (2023-2025)
   and carries no subject/topic tag.
   ============================================================ */
(function () {
  'use strict';

  var META = window.QUIZ_META || { subjects: [], years: [] };
  var RAW = window.QUIZ_DATA || [];
  var STORE_KEY = 'prelimsPyqQuiz.v1';

  /* ---------------- data helpers ---------------- */

  var QS = RAW.map(function (r, i) {
    return { id: i, y: r[0], s: r[1], t: r[2], q: r[3], o: r[4], a: r[5] };
  });

  var byYear = {}, bySubject = {}, byTopic = {};
  QS.forEach(function (q) {
    (byYear[q.y] = byYear[q.y] || []).push(q.id);
    if (q.s >= 0) {
      (bySubject[q.s] = bySubject[q.s] || []).push(q.id);
      var k = q.s + ':' + q.t;
      (byTopic[k] = byTopic[k] || []).push(q.id);
    }
  });

  var YEARS = Object.keys(byYear).map(Number).sort(function (a, b) { return b - a; });
  var TOPIC_TOTAL = META.subjects.reduce(function (n, s) { return n + s.topics.length; }, 0);

  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function subjectOf(q) { return q.s >= 0 ? META.subjects[q.s] : null; }
  function topicName(q) {
    var s = subjectOf(q);
    return s ? s.topics[q.t].n : null;
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function plural(n, one, many) { return n === 1 ? one : many; }

  /* numbered statements ("1. ... 2. ...") get their own line, but only when
     the question really is a statement list */
  function formatQ(text) {
    var t = esc(text);
    var marks = (t.match(/(?:^|\s)[1-9]\.\s/g) || []).length;
    if (marks >= 2) {
      t = t.replace(/(?:^|\s)([1-9]\.\s)/g, function (m, p1) { return '<br><b>' + p1 + '</b>'; });
    }
    // roman-numbered pair lists (I., II., III. ...) from flattened tables
    var roman = (t.match(/(?:^|\s)(I{1,3}|IV|V|VI)\.\s/g) || []).length;
    if (roman >= 2) {
      t = t.replace(/(?:^|\s)(I{1,3}|IV|V|VI)\.\s/g, function (m, p1) { return '<br><b>' + p1 + '.</b> '; });
    }
    return t.replace(/^(<br>)+/, '');
  }


  /* ---------------- inline svg icon set (no emoji, no network) ---------------- */

  var SVG = function (body, vb) {
    return '<svg viewBox="' + (vb || '0 0 24 24') + '" fill="none" stroke="currentColor" stroke-width="1.7" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  };

  var ICONS = {
    calendar: SVG('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8 14h2M14 14h2M8 17.5h2"/>'),
    target: SVG('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>'),
    doc: SVG('<path d="M6 3.5h7.5L18.5 8v12a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 20V5A1.5 1.5 0 0 1 6 3.5Z"/><path d="M13.5 3.5V8h4.5"/><path d="M8 12.5h7M8 16h5"/>'),
    bolt: SVG('<path d="M13.5 2.5 4.5 13.5h6l-1 8 9-11h-6l1-8Z"/>'),
    flame: SVG('<path d="M12 2.8c2.6 3.2 5.4 5.4 5.4 9.4A5.4 5.4 0 0 1 12 21.2a5.4 5.4 0 0 1-5.4-5.4c0-2.2 1-3.6 2.2-5 .2 1.6 1 2.4 2 2.4 1.2 0 1.8-1 1.8-2.6 0-1.4-.6-2.6-1-4.2Z"/>'),
    check: SVG('<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>'),
    clock: SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    monument: SVG('<path d="M12 2.8 21 8H3l9-5.2Z"/><path d="M5 8v9M9.5 8v9M14.5 8v9M19 8v9M3 20.5h18"/>'),
    scroll: SVG('<path d="M5 4.5h11.5a2.5 2.5 0 0 1 2.5 2.5v11a1.5 1.5 0 0 0 1.5 1.5H8a2 2 0 0 1-2-2V6"/><path d="M8.5 8.5h7M8.5 12h5"/>'),
    mask: SVG('<path d="M4 6.5c2.5-1.4 5.2-2 8-2s5.5.6 8 2c0 6-2 12-8 13.5-6-1.5-8-7.5-8-13.5Z"/><path d="M8.5 10.5c.8-.6 2-.6 2.8 0M12.7 10.5c.8-.6 2-.6 2.8 0"/><path d="M9.5 15c1.6 1.2 3.4 1.2 5 0"/>'),
    scales: SVG('<path d="M12 3.5v17M6 20.5h12"/><path d="M4 8.5h16"/><path d="M4 8.5 1.8 14h4.4L4 8.5ZM20 8.5 17.8 14h4.4L20 8.5Z"/><circle cx="12" cy="4" r="1.2"/>'),
    chart: SVG('<path d="M3.5 20.5h17"/><path d="M6.5 20.5V13M11 20.5V7M15.5 20.5v-5M20 20.5V4"/>'),
    leaf: SVG('<path d="M20 4c-8 0-14 3.6-14 10a6 6 0 0 0 6 6c6.4 0 8-6 8-16Z"/><path d="M4 20.5C6 15 10 11 15 8.5"/>'),
    globe: SVG('<circle cx="12" cy="12" r="8.6"/><path d="M3.5 12h17"/><path d="M12 3.4c2.4 2.4 3.6 5.3 3.6 8.6S14.4 18.2 12 20.6c-2.4-2.4-3.6-5.3-3.6-8.6S9.6 5.8 12 3.4Z"/>'),
    flask: SVG('<path d="M9 3.5h6"/><path d="M10 3.5v6L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9.5v-6"/><path d="M7.4 14.5h9.2"/>'),
    news: SVG('<path d="M4 5.5h12.5v14H5.5A1.5 1.5 0 0 1 4 18V5.5Z"/><path d="M16.5 9H20v9a2 2 0 0 1-2 2H5.5"/><path d="M7 9h6M7 12.5h6M7 16h4"/>')
  };

  var SUBJECT_ICON = {
    'history-ancient': 'monument', 'history-modern': 'scroll', 'art-culture': 'mask',
    'polity': 'scales', 'economy': 'chart', 'environment': 'leaf',
    'geography': 'globe', 'science': 'flask', 'current-affairs': 'news'
  };

  /* ---------------- persistence ---------------- */

  var store = { best: {}, attempts: 0 };
  try {
    var saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      store.best = saved.best || {};
      store.attempts = saved.attempts || 0;
    }
  } catch (e) { /* private mode — run without saving */ }

  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { }
  }

  /* ---------------- dom ---------------- */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var views = {
    home: $('#view-home'), years: $('#view-years'), subjects: $('#view-subjects'),
    topics: $('#view-topics'), setup: $('#view-setup'), quiz: $('#view-quiz'), result: $('#view-result')
  };

  var state = {
    mode: 'year',
    collection: null,
    config: { count: 'all', timer: 0, order: 'shuffle' },
    quiz: null,
    lastCollection: null
  };

  function show(name) {
    Object.keys(views).forEach(function (k) {
      views[k].classList.toggle('is-active', k === name);
    });
    $$('.navlink').forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-nav') === name);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------------- home ---------------- */

  $('#statQ').textContent = fmt(QS.length);
  $('#statT').textContent = fmt(TOPIC_TOTAL);
  $('#bankPill').textContent = fmt(QS.length) + ' questions';

  function renderBest() {
    var list = $('#bestList');
    var keys = Object.keys(store.best).map(function (k) { return store.best[k]; })
      .sort(function (a, b) { return b.ts - a.ts; }).slice(0, 4);
    if (!keys.length) {
      list.innerHTML = '<p class="muted">No attempts yet. Your first quiz sets the benchmark.</p>';
      return;
    }
    list.innerHTML = keys.map(function (b) {
      return '<div class="best-row"><span class="bl">' + esc(b.label) +
        '</span><span class="bv">' + b.acc + '% · ' + b.score + '/' + b.total + '</span></div>';
    }).join('');
  }
  renderBest();

  /* ---------------- year picker ---------------- */

  function renderYears(mode) {
    var grid = $('#yearGrid');
    var years = mode === 'mock' ? YEARS.filter(function (y) { return y >= 2023; }) : YEARS;
    $('#yearsTitle').textContent = mode === 'mock' ? 'Full paper mocks' : 'Choose a year';
    $('#yearsSub').textContent = mode === 'mock'
      ? 'The three most recent papers, sat end to end. No subject tagging — just the paper as it was set.'
      : 'Every question from that year\u2019s Prelims paper, in paper order.';
    grid.innerHTML = years.map(function (y) {
      var n = byYear[y].length;
      var b = store.best['year-' + y];
      var tagged = y <= 2022;
      return '<button class="year-card" data-year="' + y + '">' +
        '<span class="y">' + y + '</span>' +
        '<span class="yc">' + n + ' questions' + (tagged ? ' · topic-tagged' : ' · full paper') + '</span>' +
        '<span class="yb">' + (b ? '<i></i>Best ' + b.acc + '%' : (tagged ? 'Topic-wise' : 'Full paper')) + '</span>' +
        '<span class="bar"><i style="width:' + (b ? Math.min(100, b.acc) : 0) + '%"></i></span>' +
        '</button>';
    }).join('');
    grid.querySelectorAll('[data-year]').forEach(function (el) {
      el.addEventListener('click', function () {
        openSetup(yearCollection(Number(el.dataset.year)), function () { renderYears(mode); });
      });
    });
    bindTilt(grid);
    show('years');
  }

  function yearCollection(y) {
    return {
      key: 'year-' + y,
      label: 'Prelims ' + y,
      sub: byYear[y].length + ' questions from the ' + y + ' paper',
      ids: byYear[y].slice()
    };
  }

  /* ---------------- subject / topic pickers ---------------- */

  function renderSubjects() {
    var grid = $('#subjectGrid');
    grid.innerHTML = META.subjects.map(function (s, si) {
      var best = store.best['subject-' + s.id];
      var topicWord = s.topics.length + ' ' + plural(s.topics.length, 'topic', 'topics');
      return '<button class="subject-card" data-subject="' + si + '" style="--accent:' + s.color + '">' +
        '<div class="sc-top"><span class="sc-icon">' + (ICONS[SUBJECT_ICON[s.id]] || '') + '</span>' +
        '<span class="sc-count">' + s.count + ' Qs</span></div>' +
        '<h3>' + esc(s.name) + '</h3>' +
        '<p class="sc-sub">' + topicWord + (best ? ' · best ' + best.acc + '%' : '') + '</p>' +
        '<div class="sc-bar"><i style="width:' + (best ? Math.min(100, best.acc) : 0) + '%;background:linear-gradient(90deg,' + s.color + ',#ffffff55)"></i></div>' +
        '</button>';
    }).join('');
    grid.querySelectorAll('[data-subject]').forEach(function (el) {
      el.addEventListener('click', function () { renderTopics(Number(el.dataset.subject)); });
    });
    bindTilt(grid);
    show('subjects');
  }

  function renderTopics(si) {
    var s = META.subjects[si];
    $('#topicsTitle').textContent = s.name;
    $('#topicsSub').textContent = s.count + ' questions across ' + s.topics.length + ' topics, 2011 \u2013 2022.';
    var html = '<button class="topic-row" data-all="1">' +
      '<span class="tn">All ' + esc(s.name) + ' questions</span>' +
      '<span class="tc">' + s.count + '</span><span class="ta">→</span></button>';
    html += s.topics.map(function (t, ti) {
      return '<button class="topic-row" data-topic="' + ti + '">' +
        '<span class="tn">' + esc(t.n) + '</span>' +
        '<span class="tc">' + t.c + '</span><span class="ta">→</span></button>';
    }).join('');
    var list = $('#topicList');
    list.innerHTML = html;
    list.querySelectorAll('[data-all]').forEach(function (el) {
      el.addEventListener('click', function () {
        openSetup({
          key: 'subject-' + s.id, label: s.name,
          sub: 'All ' + s.count + ' questions in ' + s.name,
          ids: bySubject[si].slice()
        }, function () { renderTopics(si); });
      });
    });
    list.querySelectorAll('[data-topic]').forEach(function (el) {
      el.addEventListener('click', function () {
        var ti = Number(el.dataset.topic);
        var t = s.topics[ti];
        openSetup({
          key: 'topic-' + s.id + '-' + ti, label: t.n,
          sub: s.name + ' · ' + t.c + ' questions',
          ids: byTopic[si + ':' + ti].slice()
        }, function () { renderTopics(si); });
      });
    });
    show('topics');
  }

  /* ---------------- setup ---------------- */

  function openSetup(col, back) {
    state.collection = col;
    state.setupBack = back || function () { show('home'); };
    $('#setupTitle').textContent = col.label;
    $('#setupSub').textContent = col.sub;
    var n = col.ids.length;
    if (state.config.count !== 'all' && Number(state.config.count) >= n) state.config.count = 'all';
    $$('#countChips .chip').forEach(function (c) {
      var v = c.dataset.count;
      var dis = v !== 'all' && Number(v) >= n;
      c.disabled = dis;
      c.style.opacity = dis ? .4 : 1;
      c.classList.toggle('is-on', v === state.config.count && !dis);
    });
    updateSetupCount();
    show('setup');
  }

  $('#setupBack').addEventListener('click', function () {
    if (state.setupBack) state.setupBack(); else show('home');
  });

  function updateSetupCount() {
    var n = state.collection ? state.collection.ids.length : 0;
    var c = state.config.count === 'all' ? n : Math.min(Number(state.config.count), n);
    $('#setupCount').textContent = c;
    return c;
  }

  $$('#countChips .chip').forEach(function (c) {
    c.addEventListener('click', function () {
      state.config.count = c.dataset.count;
      $$('#countChips .chip').forEach(function (x) { x.classList.toggle('is-on', x === c); });
      updateSetupCount();
    });
  });
  $$('#timerChips .chip').forEach(function (c) {
    c.addEventListener('click', function () {
      state.config.timer = Number(c.dataset.timer);
      $$('#timerChips .chip').forEach(function (x) { x.classList.toggle('is-on', x === c); });
    });
  });
  $$('#orderChips .chip').forEach(function (c) {
    c.addEventListener('click', function () {
      state.config.order = c.dataset.order;
      $$('#orderChips .chip').forEach(function (x) { x.classList.toggle('is-on', x === c); });
    });
  });

  $('#startBtn').addEventListener('click', function () {
    if (state.collection) startQuiz(state.collection, state.config);
  });

  /* ---------------- quiz engine ---------------- */

  function startQuiz(col, cfg) {
    var ids = cfg.order === 'shuffle' ? shuffle(col.ids) : col.ids.slice();
    var limit = cfg.count === 'all' ? ids.length : Math.min(Number(cfg.count), ids.length);
    ids = ids.slice(0, limit);

    var items = ids.map(function (id) {
      var q = QS[id];
      var order = [0, 1, 2, 3];
      if (cfg.order === 'shuffle') order = shuffle(order);
      return {
        id: id,
        opts: order.map(function (i) { return q.o[i]; }),
        ans: order.indexOf(q.a),
        picked: null,
        correct: null,
        ms: 0
      };
    });

    state.quiz = {
      label: col.label, key: col.key, ids: ids,
      items: items, idx: 0, score: 0, streak: 0, bestStreak: 0,
      startedAt: Date.now(), timer: cfg.timer || 0, remaining: cfg.timer || 0,
      questionStart: Date.now(), tick: null, locked: false
    };
    state.lastCollection = col;
    $('#quizLabel').textContent = col.label;
    show('quiz');
    renderQuestion();
  }

  function renderQuestion() {
    var q = state.quiz;
    var item = q.items[q.idx];
    var raw = QS[item.id];
    var card = $('#qcard');

    $('#qMeta').textContent = 'Q ' + (q.idx + 1) + ' of ' + q.items.length;
    $('#scoreNum').textContent = q.score;
    $('#streakNum').textContent = q.streak;
    $('#progressFill').style.width = ((q.idx) / q.items.length * 100) + '%';

    var chips = '<span class="tag year">' + raw.y + '</span>';
    var s = subjectOf(raw);
    if (s) {
      chips += '<span class="tag topic" style="color:' + s.color + ';border-color:' + s.color + '55;background:' + s.color + '18">' +
        esc(topicName(raw)) + '</span>';
    } else {
      chips += '<span class="tag">Full paper</span>';
    }
    $('#qChips').innerHTML = chips;

    $('#qText').innerHTML = formatQ(raw.q);

    var box = $('#options');
    box.innerHTML = item.opts.map(function (text, i) {
      return '<button class="opt" data-opt="' + i + '">' +
        '<span class="key">' + 'ABCD'[i] + '</span>' +
        '<span class="txt">' + esc(text) + '</span></button>';
    }).join('');
    box.querySelectorAll('[data-opt]').forEach(function (el) {
      el.addEventListener('click', function () { answer(Number(el.dataset.opt)); });
    });

    var fb = $('#feedback');
    fb.hidden = true;
    fb.className = 'feedback';
    $('#nextBtn').disabled = true;
    $('#nextBtn').innerHTML = (q.idx === q.items.length - 1 ? 'Finish' : 'Next') + ' <span class="btn-arrow">→</span>';
    $('#skipBtn').textContent = q.idx === q.items.length - 1 ? 'Skip & finish' : 'Skip';

    q.locked = false;
    q.questionStart = Date.now();
    card.classList.remove('enter');
    void card.offsetWidth;
    card.classList.add('enter');

    startTimer();
    updateTimerUI();
  }

  function startTimer() {
    var q = state.quiz;
    stopTimer();
    if (!q.timer) { $('#timerStat').classList.remove('is-low'); $('#timerNum').textContent = '—'; return; }
    q.remaining = q.timer;
    q.tick = setInterval(function () {
      q.remaining -= 0.25;
      if (q.remaining <= 0) {
        q.remaining = 0;
        updateTimerUI();
        answer(-1, true);
        return;
      }
      updateTimerUI();
    }, 250);
  }

  function stopTimer() {
    if (state.quiz && state.quiz.tick) { clearInterval(state.quiz.tick); state.quiz.tick = null; }
  }

  function updateTimerUI() {
    var q = state.quiz;
    if (!q || !q.timer) return;
    var t = Math.ceil(q.remaining);
    $('#timerNum').textContent = t + 's';
    $('#timerStat').classList.toggle('is-low', t <= 5);
  }

  function answer(pick, timedOut) {
    var q = state.quiz;
    if (!q || q.locked) return;
    q.locked = true;
    stopTimer();

    var item = q.items[q.idx];
    var raw = QS[item.id];
    item.picked = pick;
    item.ms = Date.now() - q.questionStart;
    item.correct = pick === item.ans;

    var opts = $$('#options .opt');
    opts.forEach(function (el, i) {
      el.classList.add('is-locked');
      if (i === item.ans) el.classList.add('is-correct');
      else if (i === pick) el.classList.add('is-wrong');
      else el.classList.add('is-dim');
    });

    var fb = $('#feedback');
    var fbIcon = $('#fbIcon'), fbTitle = $('#fbTitle'), fbText = $('#fbText');
    if (item.correct) {
      q.score++; q.streak++;
      q.bestStreak = Math.max(q.bestStreak, q.streak);
      fb.className = 'feedback good';
      fbIcon.textContent = '✓';
      fbTitle.textContent = 'Correct' + (q.streak > 2 ? ' · ' + q.streak + ' in a row' : '');
      fbText.innerHTML = 'Answer: <b>' + esc(item.opts[item.ans]) + '</b>';
    } else {
      q.streak = 0;
      fb.className = 'feedback bad';
      fbIcon.textContent = '✕';
      fbTitle.textContent = timedOut ? 'Time up' : (pick === -1 ? 'Skipped' : 'Not quite');
      fbText.innerHTML = 'Correct answer: <b>' + esc(item.opts[item.ans]) + '</b>';
    }
    fb.hidden = false;
    fb.setAttribute('role', 'status');

    $('#scoreNum').textContent = q.score;
    $('#streakNum').textContent = q.streak;
    $('#progressFill').style.width = ((q.idx + 1) / q.items.length * 100) + '%';
    $('#nextBtn').disabled = false;
    $('#nextBtn').focus({ preventScroll: true });
  }

  function nextQuestion() {
    var q = state.quiz;
    if (!q) return;
    if (!q.locked) { answer(-1); return; }
    if (q.idx === q.items.length - 1) { finish(); return; }
    q.idx++;
    renderQuestion();
  }

  $('#nextBtn').addEventListener('click', nextQuestion);
  $('#skipBtn').addEventListener('click', function () { answer(-1); });
  $('#quitBtn').addEventListener('click', function () {
    var q = state.quiz;
    if (!q) { show('home'); return; }
    var answered = q.items.filter(function (i) { return i.picked !== null; }).length;
    if (answered && !confirm('Quit this quiz? Your progress so far will be scored.')) return;
    stopTimer();
    if (answered) finish(); else show('home');
  });

  /* ---------------- results ---------------- */

  function finish() {
    var q = state.quiz;
    stopTimer();
    var total = q.items.length;
    var correct = 0, wrong = 0, skipped = 0;
    var perSubject = {};
    q.items.forEach(function (it) {
      var raw = QS[it.id];
      if (it.picked === null) skipped++;
      else if (it.correct) correct++; else wrong++;
      var s = subjectOf(raw);
      var key = s ? s.name : 'Full paper';
      perSubject[key] = perSubject[key] || { c: 0, n: 0 };
      perSubject[key].n++;
      if (it.correct) perSubject[key].c++;
    });

    var acc = total ? Math.round(correct / total * 100) : 0;
    var secs = Math.round((Date.now() - q.startedAt) / 1000);

    $('#scorePct').textContent = acc + '%';
    $('#scoreFrac').textContent = correct + ' / ' + total;
    $('#rsCorrect').textContent = correct;
    $('#rsWrong').textContent = wrong;
    $('#rsSkip').textContent = skipped;
    $('#rsStreak').textContent = q.bestStreak;
    $('#rsTime').textContent = secs >= 60 ? Math.floor(secs / 60) + 'm ' + (secs % 60) + 's' : secs + 's';

    var title = acc >= 85 ? 'Excellent — that is selection-level accuracy'
      : acc >= 70 ? 'Strong run' : acc >= 50 ? 'Solid base, more revision needed' : 'Good start — review the misses';
    var sub = acc >= 85 ? 'Above the usual cut-off comfort zone. Keep the streak going across subjects.'
      : acc >= 70 ? 'You are close to a safe zone. Tighten the two weakest areas below.'
        : acc >= 50 ? 'Half the paper is under control. Revisit the topics you missed before moving on.'
          : 'Accuracy grows fast with review. Read every explanation below, then retry the misses.';
    $('#resultTitle').textContent = title;
    $('#resultSub').textContent = sub;
    $('#resultKicker').textContent = q.label + ' · ' + total + ' questions';

    var circumference = 540.4;
    var ring = $('#ringFg');
    ring.style.strokeDashoffset = circumference;
    setTimeout(function () {
      ring.style.strokeDashoffset = circumference - (circumference * acc / 100);
    }, 60);

    // best score
    var prev = store.best[q.key];
    if (!prev || acc > prev.acc) {
      store.best[q.key] = { label: q.label, acc: acc, score: correct, total: total, ts: Date.now() };
      saveStore();
    }
    store.attempts = (store.attempts || 0) + 1;
    saveStore();
    renderBest();

    // review list
    var list = $('#reviewList');
    list.innerHTML = q.items.map(function (it, i) {
      var raw = QS[it.id];
      var s = subjectOf(raw);
      var tag = s ? esc(topicName(raw)) : 'Full paper';
      var yours = it.picked === null ? 'Not attempted'
        : esc(it.opts[it.picked]);
      return '<div class="rev-item ' + (it.correct ? 'ok' : 'no') + '">' +
        '<div class="rev-meta"><span class="tag year">' + raw.y + '</span><span class="tag">' + tag + '</span></div>' +
        '<p class="rev-q"><b>' + (i + 1) + '.</b> ' + esc(raw.q) + '</p>' +
        '<div class="rev-ans">' +
        '<span class="lbl">Correct answer</span><span class="val">' + esc(it.opts[it.ans]) + '</span>' +
        (it.correct ? '' : '<span class="lbl" style="margin-top:6px">Your answer</span><span class="val bad">' + yours + '</span>') +
        '</div></div>';
    }).join('');
    $('#reviewCount').textContent = correct + ' of ' + total + ' correct';

    // retry misses
    var missed = q.items.filter(function (it) { return !it.correct; }).map(function (it) { return it.id; });
    var rw = $('#retryWrongBtn');
    rw.disabled = missed.length === 0;
    rw.textContent = missed.length ? 'Retry ' + missed.length + ' ' + plural(missed.length, 'miss', 'misses') : 'Nothing to retry';
    rw.onclick = function () {
      if (!missed.length) return;
      startQuiz({
        key: q.key + '-retry', label: q.label + ' · retry',
        sub: missed.length + ' questions you missed', ids: missed
      }, { count: 'all', timer: state.config.timer, order: 'shuffle' });
    };

    $('#againBtn').onclick = function () {
      if (state.lastCollection) startQuiz(state.lastCollection, state.config);
    };

    show('result');
    if (acc >= 60) burst(acc);
  }

  /* ---------------- navigation wiring ---------------- */

  document.addEventListener('click', function (e) {
    var nav = e.target.closest('[data-nav]');
    if (nav) {
      e.preventDefault();
      var to = nav.dataset.nav;
      if (to === 'home') { renderBest(); show('home'); }
      else if (to === 'years') renderYears('year');
      else if (to === 'mocks') renderYears('mock');
      else if (to === 'subjects') renderSubjects();
      else show(to);
      return;
    }
    var quick = e.target.closest('[data-quick]');
    if (quick) {
      var all = QS.map(function (q) { return q.id; });
      startQuiz({
        key: 'rapid', label: 'Rapid fire',
        sub: '20 random questions, 20 seconds each', ids: shuffle(all).slice(0, 20)
      }, { count: 'all', timer: 20, order: 'shuffle' });
    }
  });

  document.addEventListener('keydown', function (e) {
    if (!$('#view-quiz').classList.contains('is-active')) return;
    var k = e.key;
    if (k === 'Enter' || k === ' ') {
      if (document.activeElement && document.activeElement.tagName === 'BUTTON' &&
        document.activeElement.dataset.opt !== undefined) return;
      e.preventDefault();
      nextQuestion();
      return;
    }
    var map = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
    var idx = map[k.toLowerCase ? k.toLowerCase() : k];
    if (idx !== undefined && state.quiz && !state.quiz.locked) answer(idx);
  });

  /* ---------------- 3D tilt ---------------- */

  function bindTilt(root) {
    var cards = $$('.mode-card, .year-card, .subject-card', root || document);
    cards.forEach(function (card) {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = '1';
      card.addEventListener('pointermove', function (e) {
        if (document.body.classList.contains('no-motion')) return;
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (px * 100) + '%');
        card.style.setProperty('--my', (py * 100) + '%');
        card.style.transform = 'perspective(900px) rotateX(' + ((0.5 - py) * 7).toFixed(2) +
          'deg) rotateY(' + ((px - 0.5) * 9).toFixed(2) + 'deg) translateZ(6px)';
      });
      card.addEventListener('pointerleave', function () { card.style.transform = ''; });
    });
  }
  bindTilt(document);

  /* ---------------- background: 3D particle field ---------------- */

  var canvas = $('#bg3d');
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  var particles = [];
  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  var motionOn = true;
  var rafId = null;
  var t0 = performance.now();

  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.floor(W * DPR); canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildParticles();
  }

  function buildParticles() {
    var count = Math.max(40, Math.min(150, Math.round(W * H / 16000)));
    particles = [];
    for (var i = 0; i < count; i++) {
      particles.push({
        x: (Math.random() - 0.5) * 1.5,
        y: (Math.random() - 0.5) * 1.5,
        z: (Math.random() - 0.5) * 1.5,
        r: Math.random() * 1.9 + 0.5,
        hue: Math.random() < 0.62 ? 205 : (Math.random() < 0.5 ? 265 : 165),
        sp: 0.5 + Math.random() * 0.9
      });
    }
  }

  function project(p, angle) {
    var cosA = Math.cos(angle), sinA = Math.sin(angle);
    var x = p.x * cosA - p.z * sinA;
    var z = p.x * sinA + p.z * cosA;
    var cosB = Math.cos(angle * 0.42), sinB = Math.sin(angle * 0.42);
    var y = p.y * cosB - z * sinB;
    z = p.y * sinB + z * cosB;
    var fov = 2.4;
    var scale = fov / (fov + z + 1.2);
    return {
      x: W / 2 + x * W * 0.42 * scale + mouse.x * 26 * scale,
      y: H / 2 + y * H * 0.42 * scale + mouse.y * 26 * scale,
      s: scale
    };
  }

  function draw(now) {
    var t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    var angle = t * 0.055;

    // faint connecting web
    var pts = particles.map(function (p) { return project(p, angle + p.sp * 0.2); });
    ctx.lineWidth = 0.6;
    for (var i = 0; i < pts.length; i++) {
      for (var j = i + 1; j < pts.length; j++) {
        var dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
        var d2 = dx * dx + dy * dy;
        if (d2 < 15000) {
          var a = (1 - d2 / 15000) * 0.16;
          ctx.strokeStyle = 'rgba(130,170,255,' + a.toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.stroke();
        }
      }
    }
    // dots
    for (var k = 0; k < pts.length; k++) {
      var p = pts[k], pt = particles[k];
      var alpha = Math.max(0.12, Math.min(0.85, (p.s - 0.35) * 1.15));
      var rad = Math.max(0.5, pt.r * p.s * 1.5);
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad * 4);
      g.addColorStop(0, 'hsla(' + pt.hue + ',90%,72%,' + alpha.toFixed(3) + ')');
      g.addColorStop(1, 'hsla(' + pt.hue + ',90%,60%,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'hsla(' + pt.hue + ',95%,86%,' + Math.min(0.95, alpha + 0.15).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    if (motionOn) rafId = requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', function (e) {
    mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (rafId) cancelAnimationFrame(rafId); rafId = null; }
    else if (motionOn && !rafId) rafId = requestAnimationFrame(draw);
  });

  var motionBtn = $('#motionBtn');
  motionBtn.addEventListener('click', function () {
    motionOn = !motionOn;
    document.body.classList.toggle('no-motion', !motionOn);
    $('#motionIcon').textContent = motionOn ? '◉' : '○';
    if (motionOn) { if (!rafId) rafId = requestAnimationFrame(draw); }
    else if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  });

  resize();
  rafId = requestAnimationFrame(draw);

  /* ---------------- confetti burst (3D-ish) ---------------- */

  var fx = $('#fxCanvas');
  var fxc = fx.getContext('2d');

  function sizeFx() {
    fx.width = Math.floor(window.innerWidth * DPR);
    fx.height = Math.floor(window.innerHeight * DPR);
    fxc.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', sizeFx);
  sizeFx();

  function burst(acc) {
    if (document.body.classList.contains('no-motion')) return;
    var colors = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#f472b6'];
    var cx = window.innerWidth / 2, cy = window.innerHeight * 0.32;
    var bits = [];
    var n = Math.min(150, 60 + Math.round(acc * 0.9));
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 3 + Math.random() * 9;
      bits.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 3,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.35,
        w: 4 + Math.random() * 7, h: 3 + Math.random() * 5,
        c: colors[Math.floor(Math.random() * colors.length)],
        life: 1
      });
    }
    var start = performance.now();
    function frame(now) {
      var dt = Math.min(2.5, (now - start) / 16.7);
      fxc.clearRect(0, 0, window.innerWidth, window.innerHeight);
      var alive = false;
      for (var i = 0; i < bits.length; i++) {
        var b = bits[i];
        if (b.life <= 0) continue;
        alive = true;
        b.vy += 0.28; b.vx *= 0.995;
        b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
        b.life -= 0.011 * dt;
        fxc.save();
        fxc.translate(b.x, b.y);
        fxc.rotate(b.rot);
        fxc.globalAlpha = Math.max(0, b.life);
        fxc.fillStyle = b.c;
        fxc.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.rot)));
        fxc.restore();
      }
      if (alive) requestAnimationFrame(frame);
      else fxc.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
    requestAnimationFrame(frame);
  }

  /* ---------------- boot ---------------- */

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    motionOn = false;
    document.body.classList.add('no-motion');
    $('#motionIcon').textContent = '○';
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    ctx.clearRect(0, 0, W, H);
  }

  // fill static icon placeholders
  $$('[data-icon]').forEach(function (el) {
    var ic = ICONS[el.dataset.icon];
    if (ic) el.innerHTML = ic;
  });

  show('home');
})();
