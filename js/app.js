/* =========================================================
   理科トラベル（2026-12-19 上村先生）
   ・番号は聞かない。同じ iPad の単語トラベル（localStorage "tangoTravel_v1"）の、今の学年の番号と名前を読むだけ（書きこまない）。
   ・成績QRは作らない。
   ・1話＝絵の場面＋大事なところで課題5問。正解で+10（1問1回だけ）、読み終わりで+10。
   ・読み終わったら「考えたこと・わかったこと」。字数で星のかけら（15字以上★1、50字以上★2、100字以上★3、150字以上★4）。1つ＝500ポイント分。
     コインにかえるか、スターのままとっておける。
   ・ポイントは単語トラベルと共通：localStorage "tt_rika_log" に {w,q,b} を足すだけ。単語トラベルを開くと、1回だけ通帳に入る。
   ・話は教科書の順に続けて読む。「単元をえらぶ」で変えられる。最後の「灯台」の単元は、ほかの話（第1〜96話）を全部読み終えてから開く。
   ・1/1：生徒は第1〜60話を読める（STUDENT_EPS）。第61話からは「いま作っています」。（1/1 午前は第57話まで）（12/31 は第56話まで）（12/30 は第52話まで）先生の確認用番号（1899・2899・3899）は全部の話を見られる。
   ========================================================= */
(function () {
  "use strict";
  var STUDENTS_OPEN = true;                  // 12/19：生徒にも開く（上村先生 12/21 から生徒に見せる）
  var STUDENT_EPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]; // 生徒が読める話。話ができたら、ここに番号を足す
  var TEST_NUMS = ["1899", "2899", "3899"];  // 単語トラベルと同じ、先生の確認用番号
  var TANGO_URL = "/Tango-test/tango_travel/";
  var KEY = "rikaTravel_v1", LOG = "tt_rika_log";
  var STAR_PT = 500, Q_PT = 10, READ_PT = 10;
  var TIERS = [[150, 4], [100, 3], [50, 2], [15, 1]];
  var LAST_UNIT_FIRST = 97;                  // 灯台の単元（第97〜100話）
  var app = document.getElementById("app"), sky = document.getElementById("sky");
  var U = window.RIKA_UNITS, L = window.RIKA_LIST;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ep3(n) { return ("00" + n).slice(-3); }
  function meta(n) { return L[n - 1]; }
  function unitOf(n) { return U[meta(n).u]; }

  /* ---------- 単語トラベルの番号（読むだけ） ---------- */
  function tango() { try { var t = JSON.parse(localStorage.getItem("tangoTravel_v1")); return t && t.v === 1 && t.entryYear ? t : null; } catch (e) { return null; } }
  function gradeOf(ey) {   // 単語トラベルと同じ：4月8日で学年が上がる（端末の時計）
    var d = new Date();
    if (d < new Date(ey + 1, 3, 8)) return 1;
    if (d < new Date(ey + 2, 3, 8)) return 2;
    return 3;
  }
  var T = null, G = 0, NUM = "", WHO = "", TESTER = false;
  function readTango() {
    T = tango(); if (!T) return false;
    G = gradeOf(T.entryYear); NUM = (T.nums && T.nums[G]) || ""; if (!NUM) return false;
    WHO = T.entryYear + "-" + NUM; TESTER = TEST_NUMS.indexOf(String(NUM)) >= 0; return true;
  }

  /* ---------- 理科トラベルの記録（この端末。番号ごとに分ける） ---------- */
  var ALL = null, S = null;
  function load() { try { var x = JSON.parse(localStorage.getItem(KEY)); if (x && x.v === 1 && x.who) return x; } catch (e) {} return {v: 1, who: {}}; }
  // 12/19 dot さんの指摘：同じ端末で理科を2画面開いていても、星が二重に使われないように。
  // 星の数（stars・starGot）は、いつも保存ずみの値を正とする。ふつうの保存の前に保存ずみの値をとりこみ、
  // 星を変えるときだけ（pushing）、保存ずみの値から計算して書く。
  var pushing = false;
  function fresh() { var c = load(); return c.who[WHO] || null; }
  function pullStars() {
    var f = fresh(); if (!f || !S) return;
    S.stars = +f.stars || 0; S.starGot = +f.starGot || 0;
    if ((+f.seq || 0) > (S.seq || 0)) S.seq = +f.seq;
    Object.keys(f.eps || {}).forEach(function (n) { var x = f.eps[n]; if (x && x.star != null && S.eps[n] && S.eps[n].star == null) S.eps[n].star = x.star; });
  }
  function save() { if (!pushing) pullStars(); try { localStorage.setItem(KEY, JSON.stringify(ALL)); return true; } catch (e) { return false; } }
  function saveStars() { pushing = true; var ok = save(); pushing = false; return ok; }
  function me() {
    ALL = load();
    if (!ALL.who[WHO]) ALL.who[WHO] = {cur: 1, eps: {}, stars: 0, starGot: 0, seq: 0, op: 0};
    S = ALL.who[WHO]; return S;
  }
  function E(n) { S.eps[n] = S.eps[n] || {sc: 0, q: {}, read: 0}; return S.eps[n]; }
  function readCount(a, b) { var c = 0; for (var i = a; i <= b; i++) if (S.eps[i] && S.eps[i].read) c++; return c; }
  function lastOpen() { return TESTER || readCount(1, LAST_UNIT_FIRST - 1) >= LAST_UNIT_FIRST - 1; }
  function locked(n) { return n >= LAST_UNIT_FIRST && !lastOpen(); }

  /* ---------- 単語トラベルへポイントを送る（ログに足すだけ） ---------- */
  // 12/19 dot さんの指摘：単語トラベル側は1件 2,000 まで。まとめて送ると受けとれないので、amounts は1件ずつ（星は1つ＝500 で1件）。
  // 何件でも1回の書きこみで足す。足した q の一覧を返す（失敗は null）。
  function sendPts(b) {
    var amounts = Array.isArray(b) ? b : [b];
    var log; try { log = JSON.parse(localStorage.getItem(LOG)); } catch (e) { log = null; }
    if (!Array.isArray(log)) log = [];
    var maxq = S.seq || 0; log.forEach(function (e) { if (e && e.w === WHO && +e.q > maxq) maxq = +e.q; });
    var qs = [], t0 = Date.now();
    amounts.forEach(function (a) { var q = maxq + qs.length + 1; qs.push(q); log.push({w: WHO, q: q, b: a, t: t0}); });
    // 単語トラベルが受けとりずみの分だけ、古いものから消す（受けとり前の分は消さない）
    var done = 0; try { var t = tango(); if (t && t.rika && t.rika.w === WHO) done = +t.rika.done || 0; } catch (e) {}
    if (log.length > 400) log = log.filter(function (e) { return !(e && e.w === WHO && +e.q <= done); });
    try { localStorage.setItem(LOG, JSON.stringify(log)); } catch (e) { return null; }
    S.seq = qs[qs.length - 1]; save(); return qs;
  }
  // 送った分を取り消す（星を減らす保存に失敗したとき。単語トラベルがまだ受けとっていない分だけ消える）
  function unsend(qs) {
    try { var log = JSON.parse(localStorage.getItem(LOG)); if (!Array.isArray(log)) return;
      log = log.filter(function (e) { return !(e && e.w === WHO && qs.indexOf(+e.q) >= 0); });
      localStorage.setItem(LOG, JSON.stringify(log)); } catch (e) {}
  }

  // ほかの画面が保存したら、星の数をとりこむ（表示はつぎに画面をかえたときに新しくなる）
  window.addEventListener("storage", function (ev) { if (ev.key === KEY || ev.key === null) { try { pullStars(); } catch (x) {} } });

  /* ---------- 画面の部品 ---------- */
  function setSky(u) { var c = u.col; sky.style.background = "linear-gradient(180deg," + c[0] + " 0%," + c[1] + " 40%," + c[2] + " 78%," + c[3] + " 100%)"; }
  function bar(title, back) {
    return '<div class="bar">' + (back ? '<button class="back" id="bk">← もどる</button>' : '') + '<div class="t">' + title + '</div>' +
      '<span class="chip stars" title="星のかけら">★' + S.stars + '</span><button class="chip tango" id="travels">🧳 ほかのトラベルへ</button></div>';
  }
  function wireBack(fn) { if ($("bk")) $("bk").onclick = fn || home; if ($("travels")) $("travels").onclick = travels; }
  // 12/19 上村先生：ほかのトラベルへのボタンは上に1つだけ。押すと、単語・英文法・漢字が並ぶ（今いる理科はのせない）
  function travels() {
    var o = document.createElement("div"); o.className = "night"; o.style.justifyContent = "center"; o.style.background = "rgba(10,16,48,.75)";
    o.innerHTML = '<div class="card" style="width:min(92vw,460px);max-height:90vh;overflow:auto"><div class="h1" style="color:#1a2340">🧳 ほかのトラベル</div>' +
      '<a class="btn gold" style="text-align:center;text-decoration:none" href="' + TANGO_URL + '">🌏 単語トラベル</a>' +
      '<a class="btn" style="text-align:center;text-decoration:none;background:#2f7fd8" href="' + TANGO_URL + 'eibunpo/index.html">📘 英文法トラベル</a>' +
      '<a class="btn" style="text-align:center;text-decoration:none;background:#7b4fc9" href="/kanji-travel/">✍️ 漢字トラベル</a>' +
      // 12/22 上村先生：ほかのトラベルが3つしか出なかった → 歴史・地理・公民も
      '<a class="btn" style="text-align:center;text-decoration:none;background:#8a2a3a" href="/rekishi-travel/">🏺 歴史トラベル</a>' +
      '<a class="btn" style="text-align:center;text-decoration:none;background:#1f6f8b" href="/chiri-travel/">🗺️ 地理トラベル</a>' +
      '<a class="btn" style="text-align:center;text-decoration:none;background:#c8661c" href="/koumin-travel/">🏛️ 公民トラベル</a>' +
      '<button class="btn gray" id="tvBack">もどる</button></div>';
    document.body.appendChild(o);
    var close = function () { document.removeEventListener("keydown", key); o.remove(); };
    var key = function (e) { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", key); $("tvBack").onclick = close; o.onclick = function (e) { if (e.target === o) close(); };
  }
  function pic(src, draw, u, big, zu) {   // 12/21 zu＝絵のとなりに置く文字なしの図（スマホでは絵の下）
    if (zu) return '<div class="pz">' + pic(src, draw, u, big) + '<img class="zu" src="img/' + esc(zu) + '" alt="観察の図" onerror="this.remove()"></div>';
    var c = u.col, ph = 'linear-gradient(160deg,' + c[0] + ',' + c[1] + ' 45%,' + c[2] + ' 80%,' + c[3] + ')';
    return '<div class="pic' + (big ? ' big' : '') + '" style="background:' + ph + '">' +
      '<div class="ph"><b>' + (big ? '✨ 感動の一枚絵 ✨' : '🎨 イラスト準備中') + '</b>' + (TESTER && draw ? '<small>' + esc(draw) + '</small>' : '') + '</div>' +
      '<img src="img/' + esc(src) + '" alt="" onerror="this.remove()"></div>';
  }
  function lines(arr) {
    return (arr || []).map(function (l) {
      var who = l[0], cls = /^(はると|れんと|ひなた|みさき|みなみ|海野さん)$/.test(who) ? who : "other";
      return '<div class="line"><span class="nm ' + cls + '">' + esc(who) + '</span><div class="tx">' + esc(l[1]) + '</div></div>';
    }).join("");
  }
  function tbText(n) { return meta(n).tb.replace(/（[^）]*(推定|未確認)[^）]*）/g, "").replace(/\s+/g, " ").trim(); }

  /* ---------- 入口 ---------- */
  function gate() {
    setSky(U[0]);
    if (!readTango()) {
      app.innerHTML = '<div class="logo">🔬 理科トラベル</div><div class="card center"><div class="h1">はじめに</div>' +
        '<p>理科トラベルは、単語トラベルの番号と名前で始めます。<br>先に<b>単語トラベル</b>で、今の学年の番号を入れてから来てね。</p>' +
        '<a class="btn" style="text-align:center;text-decoration:none" href="' + TANGO_URL + '">単語トラベルを開く</a></div>';
      return;
    }
    if (!STUDENTS_OPEN && !TESTER) {
      app.innerHTML = '<div class="bar"><div class="t"></div><a class="chip tango" href="' + TANGO_URL + '">← 単語トラベルへ戻る</a></div><div class="logo">🔬 理科トラベル</div>' +
        '<div class="card"><div class="h1">🚧 準備中</div><p style="font-size:18px;font-weight:800">理科トラベルは準備中です</p><p class="hint">始まったら、先生からお知らせします。</p></div>';
      return;
    }
    me();
    if (!S.op) return opening();
    home();
  }
  // オープニング：写真のような夜明け（人物なし・文字なし）→ 第1話へ
  function opening() {
    var o = document.createElement("div"); o.className = "op";
    o.innerHTML = '<div class="pic" style="background:linear-gradient(180deg,#0d1b4c,#5b3a8c 40%,#e98aa6 78%,#f6c56a)"><div class="ph"><b>🌅 オープニングの絵（準備中）</b>' +
      (TESTER ? '<small>実写のような夜明けの野原。半分うもれたガラスびんの手紙が光る。遠くに小さな灯台。人物・文字なし。</small>' : '') +
      '</div><img src="img/opening.webp" alt="" onerror="this.remove()"></div><div class="nar">夜明けの野原で、ガラスびんが光っていた。</div>' +
      '<button class="btn gold" id="opgo" style="max-width:420px;margin:10px auto;opacity:0;animation:appear .8s 3.2s forwards">' + (S.op ? 'もどる' : '旅をはじめる') + '</button>';
    document.body.appendChild(o);
    $("opgo").onclick = function () { o.remove(); if (!S.op) { S.op = 1; save(); read(1); } else home(); };   // 初回だけ保存して第1話へ。2回目からは何も保存せず、ホームにもどる
  }

  /* ---------- ホーム ---------- */
  function home() {
    var n = S.cur || 1, m = meta(n), u = unitOf(n); setSky(u);
    var total = readCount(1, 100);
    var h = bar("🔬 理科トラベル") +
      '<div class="logo">🔬 理科トラベル</div><div class="sub">海の底から届いた手紙　─　5人と海野さんの観察の旅</div>' +
      '<div class="card"><div class="who">' + G + '年　' + esc(NUM) + '　' + esc(T.name || "") + (TESTER ? '　<span class="tmark">先生の確認用</span>' : '') + '</div>' +
      '<p class="hint" style="margin:4px 0 0">読んだ話 ' + total + ' / 100　　星のかけら ★' + S.stars + '（もらった数 ' + S.starGot + '）</p></div>' +
      '<div class="card"><div class="hint">' + esc(u.grade + "年　" + u.name + "（" + u.field + "）") + '</div><div class="h1">第' + n + '話　' + esc(m.t) + '</div>' +
      '<div class="hint">' + esc(m.sci) + '</div>' +
      (locked(n) ? '<div class="warn">最後の「灯台」の話は、第1〜96話を全部読み終えてから開きます。（あと ' + (96 - readCount(1, 96)) + ' 話）</div>' :
        '<button class="btn gold" id="go">' + (S.eps[n] && S.eps[n].sc ? "つづきから読む" : "読む") + '</button>') +
      '</div><button class="btn gray" id="units">📚 単元をえらぶ</button><button class="btn gray" id="note">📓 ふり返りノート</button>' +
      '<button class="btn gray" id="wallet">★ 星のかけら（' + S.stars + '）</button>' +
      '<button class="btn gray" id="op2">🌅 オープニングをもう一度見る</button>';   // 12/20 上村さん：生徒も見られるように
    app.innerHTML = h;
    if ($("go")) $("go").onclick = function () { read(n); };
    $("units").onclick = units; $("note").onclick = note; $("wallet").onclick = wallet;
    if ($("travels")) $("travels").onclick = travels;   // 12/20 ホームでも「ほかのトラベルへ」が開くように（今までホームだけつながっていなかった）
    if ($("op2")) $("op2").onclick = opening;
  }

  /* ---------- 単元をえらぶ ---------- */
  function units() {
    setSky(unitOf(S.cur || 1));
    var h = bar("📚 単元をえらぶ", true) + '<p class="sub" style="text-align:left">ふつうは、教科書の順に続けて読みます。ほかの単元から読むこともできます。</p>';
    U.forEach(function (u, ui) {
      h += '<div class="unit">' + u.grade + '年　' + esc(u.name) + '<small>' + esc(u.field + "：" + u.topic) + '</small></div>';
      u.eps.forEach(function (n) {
        var m = meta(n), e = S.eps[n], lk = locked(n);
        var st = lk ? "🔒" : e && e.read ? ("✓" + (e.star ? ' <span class="stars">' + "★".repeat(e.star) + '</span>' : "")) : (e && e.sc ? "読みかけ" : "");
        h += '<button class="ep' + (lk ? ' lock' : '') + '" data-n="' + n + '"><span class="no">第' + n + '話</span><span class="ti">' + esc(m.t) + '<small>' + esc(m.sci) + (window.RIKA_READY && RIKA_READY.indexOf(n) < 0 ? '' : '') + '</small></span><span class="st">' + st + '</span></button>';
      });
    });
    app.innerHTML = h; wireBack();
    app.querySelectorAll(".ep").forEach(function (b) {
      b.onclick = function () {
        var n = +b.getAttribute("data-n");
        if (locked(n)) { alert("最後の「灯台」の話は、第1〜96話を全部読み終えてから開きます。（あと " + (96 - readCount(1, 96)) + " 話）"); return; }
        S.cur = n; save(); read(n);
      };
    });
  }

  /* ---------- 話を読む ---------- */
  function loadEp(n, cb) {
    if (RIKA_EP[n]) return cb(RIKA_EP[n]);
    var s = document.createElement("script"); s.src = "js/ep/ep" + ep3(n) + ".js?v=r1";
    s.onload = function () { cb(RIKA_EP[n] || null); }; s.onerror = function () { cb(null); };
    document.head.appendChild(s);
  }
  function studentOK(n) { return TESTER || STUDENT_EPS.indexOf(n) >= 0; }
  function read(n) {
    if (locked(n)) return home();
    if (!studentOK(n)) { S.cur = n; save(); return notYet(n); }   // 生徒は、できあがった話だけ
    S.cur = n; save();
    loadEp(n, function (ep) { if (!ep) return notYet(n); scene(n, ep, Math.min(E(n).sc || 0, ep.scenes.length - 1)); });
  }
  function notYet(n) {
    var m = meta(n), u = unitOf(n); setSky(u);
    app.innerHTML = bar("第" + n + "話", true) + '<div class="card"><div class="hint">' + esc(u.grade + "年　" + u.name) + '</div><div class="h1">第' + n + '話　' + esc(m.t) + '</div>' +
      '<p>この話は、いま作っています。できあがるまで、もう少し待っていてね。</p>' +
      (TESTER ? '<div class="drawnote">先生用：理科の中身「' + esc(m.sci) + '」／感動の場面「' + esc(m.kando) + '」／教科書 ' + esc(tbText(n)) + '</div>' : '') +
      (n > 1 ? '<button class="btn gray" id="prev">← 第' + (n - 1) + '話へ</button>' : '') + (n < 100 && !locked(n + 1) ? '<button class="btn gray" id="next">第' + (n + 1) + '話へ →</button>' : '') + '</div>';
    wireBack();
    if ($("prev")) $("prev").onclick = function () { read(n - 1); };
    if ($("next")) $("next").onclick = function () { read(n + 1); };
  }
  function scene(n, ep, i) {
    var sc = ep.scenes[i], u = unitOf(n), e = E(n); setSky(u);
    e.sc = i; save();
    var head = bar("第" + n + "話　" + esc(meta(n).t), true) + '<div class="prog"><i style="width:' + Math.round(i / ep.scenes.length * 100) + '%"></i></div>';
    if (sc.q) return question(n, ep, i, head);
    app.innerHTML = head + '<div class="card">' + pic(sc.img, sc.draw, u, sc.big, sc.zu) +
      (sc.cap ? '<div class="cap">' + esc(sc.cap) + '</div>' : '') + lines(sc.lines) +
      '<div class="nav">' + (i > 0 ? '<button class="btn gray" id="pv">← もどる</button>' : '') + '<button class="btn" id="nx">' + (sc.end ? "読み終わった！" : "つぎへ →") + '</button></div></div>';
    wireBack();
    if ($("pv")) $("pv").onclick = function () { scene(n, ep, prevIdx(ep, i)); };
    $("nx").onclick = function () { if (sc.end || i >= ep.scenes.length - 1) finish(n, ep); else scene(n, ep, i + 1); };
  }
  function prevIdx(ep, i) { return Math.max(0, i - 1); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function question(n, ep, i, head) {
    var q = ep.scenes[i].q, e = E(n), qi = ep.scenes.slice(0, i + 1).filter(function (s) { return s.q; }).length, u = unitOf(n);
    var order = shuffle(q.ch.map(function (_, k) { return k; })), tries = 0, done = !!e.q[qi];
    function draw(only) {
      var list = only || order;
      app.innerHTML = head + '<div class="card"><span class="qtag">課題 ' + qi + ' / 5</span><div class="qt">' + esc(q.t) + '</div>' +
        list.map(function (k) { return '<button class="choice" data-k="' + k + '">' + esc(q.ch[k]) + '</button>'; }).join("") +
        '<div id="fb"></div><div class="nav">' + (i > 0 ? '<button class="btn gray" id="pv">← もどる</button>' : '') + '</div></div>';
      wireBack();
      if ($("pv")) $("pv").onclick = function () { scene(n, ep, i - 1); };
      app.querySelectorAll(".choice").forEach(function (b) {
        b.onclick = function () {
          var k = +b.getAttribute("data-k");
          if (k === q.a) {
            b.classList.add("ok");
            app.querySelectorAll(".choice").forEach(function (x) { x.disabled = true; });
            var got = 0; if (!e.q[qi]) { e.q[qi] = 1; save(); if (sendPts(Q_PT)) got = Q_PT; }
            $("fb").innerHTML = '<div class="fb" style="color:#2f9e62">⭕ せいかい！' + (got ? '<span class="pt">+' + got + ' ポイント</span>' : '') + '</div>' + lines(q.after) +
              '<button class="btn" id="nx">つぎへ →</button>';
            $("nx").onclick = function () { if (i >= ep.scenes.length - 1) finish(n, ep); else scene(n, ep, i + 1); };
          } else {
            tries++;
            b.classList.add("ng"); b.disabled = true;
            var two = shuffle([q.a, k === q.a ? order.filter(function (x) { return x !== q.a; })[0] : order.filter(function (x) { return x !== q.a && x !== k; })[0]]);
            $("fb").innerHTML = '<div class="fb" style="color:#e0543a">もう一度考えてみよう。</div>' + lines([q.hint]) +
              (tries === 1 ? '<button class="btn gray" id="re">ヒントを見て、もう一度（2つからえらぶ）</button>' : '');
            if ($("re")) $("re").onclick = function () { draw(two); $("fb").innerHTML = lines([q.hint]); };
          }
        };
      });
    }
    draw();
    if (done) $("fb").innerHTML = '<div class="hint">この課題は、もう正解しています（ポイントは1回だけ）。</div>';
  }

  /* ---------- 読み終わり → ふり返り ---------- */
  function finish(n, ep) {
    var e = E(n), first = !e.read, got = 0;
    if (first) { e.read = 1; e.at = Date.now(); save(); if (sendPts(READ_PT)) got = READ_PT; }
    reflect(n, ep, first ? got : -1);
  }
  // 字数：空白は数えない。同じ字が4つ以上続くところは1字、同じ2〜4字の3回以上のくり返しは1回分だけ数える（連打をはじく）
  function clean(s) {
    s = String(s || "").replace(/\s+/g, "");
    s = s.replace(/(.)\1{3,}/g, "$1");
    s = s.replace(/(.{2,4})\1{2,}/g, "$1");
    return s;
  }
  function storyText(ep) { return ep.scenes.map(function (s) { return (s.cap || "") + (s.lines || []).map(function (l) { return l[1]; }).join("") + (s.q ? s.q.t + q2(s.q) : ""); }).join("").replace(/\s+/g, ""); }
  function q2(q) { return q.ch.join("") + (q.after || []).map(function (l) { return l[1]; }).join(""); }
  // 書き直しが必要か（ゆるめに判定）。理由の文を返す。なければ ""。
  function needRewrite(a, b, ep) {
    var ra = String(a || "").replace(/\s+/g, ""), rb = String(b || "").replace(/\s+/g, "");
    if (ra && rb && ra === rb) return "2つの欄に、同じ文が入っています。それぞれ、ちがうことを書いてね。";
    var st = storyText(ep);
    var copied = [ra, rb].some(function (t) { return t.length >= 12 && st.indexOf(t) >= 0; });
    if (copied) return "お話のセリフを、そのまま写しているようです。自分のことばで書いてね。";
    var bad = [ra, rb].some(function (t) {
      if (t.length < 15) return false;
      var c = clean(t);
      if (c.length < t.length * 0.5) return true;                                    // 連打・くり返しが多い
      var latin = (t.match(/[A-Za-zＡ-Ｚａ-ｚ]/g) || []).length; if (latin > t.length * 0.5) return true;   // アルファベットの羅列
      var sym = (t.match(/[0-9０-９!-/:-@\[-`{-~！-／：-＠［-｀｛-～、。・ー]/g) || []).length; if (sym > t.length * 0.5) return true;   // 記号・数字の羅列
      var hira = (t.match(/[ぁ-ん]/g) || []).length;
      if (t.length >= 15 && hira < t.length * 0.12 && !/[。、]/.test(t)) return true;  // 文になっていない単語の羅列
      return false;
    });
    if (bad) return "意味のある文になっていないところがあるようです。考えたこと・わかったことを、文で書いてね。";
    return "";
  }
  function count(a, b) { return clean(a).length + clean(b).length; }
  function tierOf(c) { for (var i = 0; i < TIERS.length; i++) if (c >= TIERS[i][0]) return TIERS[i][1]; return 0; }
  function nextTier(c) { for (var i = TIERS.length - 1; i >= 0; i--) if (c < TIERS[i][0]) return TIERS[i]; return null; }
  function reflect(n, ep, readGot) {
    var e = E(n), m = meta(n), u = unitOf(n); setSky(u);
    var r = e.refl || {a: "", b: ""};
    app.innerHTML = bar("第" + n + "話　ふり返り", true) +
      (readGot >= 0 ? '<div class="card"><div class="h1">📖 第' + n + '話を読み終わった！' + (readGot ? '<span class="pt">+' + readGot + ' ポイント</span>' : '') + '</div>' +
        '<div class="hint">教科書で確かめよう：' + esc(tbText(n)) + '</div></div>' : '') +
      '<div class="card"><div class="h1">✏️ この話で、考えたこと・わかったこと</div>' +
      '<div class="rule">15字以上で書いてください（15字以上で★1つ、50字以上で★2つ、100字以上で★3つ、150字以上で★4つ）</div>' +
      '<label class="who" for="ra">この話で、考えたこと</label><textarea id="ra">' + esc(r.a) + '</textarea>' +
      '<label class="who" for="rb">この話で、わかったこと</label><textarea id="rb">' + esc(r.b) + '</textarea>' +
      '<div class="cnt" id="cnt"></div><div id="warn"></div>' +
      (e.star != null ? '<p class="hint">この話の星のかけらは、もうもらっています（★' + e.star + '）。書き直しはできます。</p>' : '') +
      '<button class="btn gold" id="ok">書けた！</button>' + (e.star != null ? '' : '<button class="btn gray" id="skip">今は書かない（あとで書ける）</button>') + '</div>';
    wireBack();
    function upd() {
      var c = count($("ra").value, $("rb").value), t = tierOf(c), nt = nextTier(c);
      $("cnt").textContent = "いま" + c + "字" + (t ? "　★" + t + "つ" : "") + (nt ? "　あと" + (nt[0] - c) + "字で★" + nt[1] + "つ" : "　（いちばん多い★4つ）");
      $("ok").disabled = c < 15;
    }
    $("ra").oninput = $("rb").oninput = upd; upd();
    if ($("skip")) $("skip").onclick = function () { afterRead(n); };
    $("ok").onclick = function () {
      var a = $("ra").value.trim(), b = $("rb").value.trim(), why = needRewrite(a, b, ep);
      if (why) {
        $("warn").innerHTML = '<div class="warn">' + esc(why) + '</div><button class="btn gray" id="redo">書き直す</button>' +
          (e.star != null ? '' : '<button class="btn gray" id="nostar">書き直さずに終える（星のかけらはもらえません）</button>');
        $("redo").onclick = function () { $("warn").innerHTML = ""; $("ra").focus(); };
        if ($("nostar")) $("nostar").onclick = function () { e.refl = {a: a, b: b, at: Date.now()}; e.star = 0; save(); afterRead(n); };
        return;
      }
      e.refl = {a: a, b: b, at: Date.now()};
      pullStars();   // ほかの画面で、この話の星をもう受けとっていないか
      if (e.star != null) { save(); return afterRead(n); }
      var k = tierOf(count(a, b)); e.star = k; S.stars += k; S.starGot += k;
      if (!saveStars()) { e.star = null; S.stars -= k; S.starGot -= k; alert("保存できませんでした。もう一度「書けた」を押してね。"); return; }
      starFall(k, function () { afterRead(n); });
    };
  }
  // 星のかけらが空から降ってくる（音なし）
  function starFall(k, done) {
    var o = document.createElement("div"); o.className = "night";
    var fr = ""; for (var i = 0; i < k; i++) fr += '<div class="frag" style="left:' + (50 + (i - (k - 1) / 2) * 16) + '%;margin-left:-23px;animation-delay:' + (i * 0.35) + 's">⭐</div>';
    o.innerHTML = '<div class="bg"></div>' + fr + '<div class="msg"><div class="h1">星のかけら ×' + k + '</div><p>' + (k * STAR_PT) + 'ポイント分</p>' +
      '<button class="btn gold" id="toCoin">コインにかえる</button><button class="btn gray" id="keep">スターのまま、とっておく</button></div>';
    document.body.appendChild(o);
    $("toCoin").onclick = function () { convert(k); o.remove(); done(); };
    $("keep").onclick = function () { o.remove(); done(); };
  }
  function convert(k) {
    pullStars();   // ほかの画面で使った分を、先にとりこむ（同じ星は1回だけ交換）
    k = Math.min(k, S.stars); if (k <= 0) { alert("星のかけらはもう残っていません（ほかの画面でコインにかえたかもしれません）。"); return 0; }
    var a = []; for (var i = 0; i < k; i++) a.push(STAR_PT);   // 星1つ＝500 を1件ずつ（何個でも 2,000 の上限にかからない）
    var qs = sendPts(a);
    if (!qs) { alert("コインにかえられませんでした。もう一度ためしてね。"); return 0; }
    S.stars -= k;
    if (!saveStars()) { S.stars += k; unsend(qs); alert("コインにかえられませんでした。もう一度ためしてね。"); return 0; }   // 星は減らさず、送った分も取り消す
    return k;
  }
  function afterRead(n) {
    var nx = n + 1, u = unitOf(n); setSky(u);
    var can = n < 100 && !locked(nx);
    if (can) { S.cur = nx; save(); }
    app.innerHTML = bar("第" + n + "話", true) + '<div class="card"><div class="h1">🌟 第' + n + '話、おつかれさま！</div>' +
      '<p class="hint">ポイントは、単語トラベルを開くと入ります（単語トラベルと共通のコイン）。</p>' +
      (n === 100 ? '<p>全100話、読み終わりました。5人と海野さんの手紙は、次のだれかのもとへ。</p>' :
        can ? '<button class="btn gold" id="nx">第' + nx + '話へ →</button>' :
        '<div class="warn">最後の「灯台」の話は、第1〜96話を全部読み終えてから開きます。（あと ' + (96 - readCount(1, 96)) + ' 話）</div>') +
      '<button class="btn gray" id="hm">ホームへ</button></div>';
    wireBack();
    if ($("nx")) $("nx").onclick = function () { read(nx); };
    $("hm").onclick = home;
  }

  /* ---------- 星のかけら ---------- */
  function wallet() {
    app.innerHTML = bar("★ 星のかけら", true) + '<div class="card"><div class="h1">★ ' + S.stars + ' こ（' + (S.stars * STAR_PT) + 'ポイント分）</div>' +
      '<p class="hint">星のかけら1つ＝500ポイント分。好きなときに、単語トラベルのコインにかえられます。これまでにもらった数：' + S.starGot + '</p>' +
      (S.stars ? '<button class="btn gold" id="one">1つだけコインにかえる（+500）</button>' + (S.stars > 1 ? '<button class="btn gray" id="all">全部コインにかえる（+' + (S.stars * STAR_PT) + '）</button>' : '') :
        '<p>話を読み終えて、ふり返りを書くと、星のかけらが降ってきます。</p>') + '</div>';
    wireBack();
    if ($("one")) $("one").onclick = function () { convert(1); wallet(); };
    if ($("all")) $("all").onclick = function () { convert(S.stars); wallet(); };
  }

  /* ---------- ふり返りノート ---------- */
  function note() {
    var ns = Object.keys(S.eps).map(Number).filter(function (n) { return S.eps[n].refl; }).sort(function (a, b) { return a - b; });
    var yet = Object.keys(S.eps).map(Number).filter(function (n) { return S.eps[n].read && !S.eps[n].refl; }).sort(function (a, b) { return a - b; });
    app.innerHTML = bar("📓 ふり返りノート", true) +
      (yet.length ? '<div class="card"><div class="h1" style="font-size:17px">まだ書いていない話</div>' + yet.map(function (n) { return '<button class="btn gray" data-n="' + n + '">第' + n + '話　' + esc(meta(n).t) + ' を書く</button>'; }).join("") + '</div>' : '') +
      (ns.length ? ns.map(function (n) {
      var e = S.eps[n];
      return '<div class="card"><div class="h1" style="font-size:17px">第' + n + '話　' + esc(meta(n).t) + ' <span class="stars">' + "★".repeat(e.star || 0) + '</span></div>' +
        '<div class="hint">考えたこと</div><p style="margin:2px 0 8px">' + esc(e.refl.a) + '</p><div class="hint">わかったこと</div><p style="margin:2px 0 8px">' + esc(e.refl.b) + '</p>' +
        '<button class="btn gray" data-n="' + n + '">書き直す</button></div>';
    }).join("") : (yet.length ? '' : '<div class="card"><p>まだ、ふり返りはありません。</p></div>'));
    wireBack();
    app.querySelectorAll("button[data-n]").forEach(function (b) {
      b.onclick = function () { var n = +b.getAttribute("data-n"); loadEp(n, function (ep) { if (ep) reflect(n, ep, -1); }); };
    });
  }

  window.RikaTest = {needRewrite: needRewrite, count: count, tierOf: tierOf, clean: clean};
  gate();
})();
