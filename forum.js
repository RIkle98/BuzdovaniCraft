(function () {
  var API = "https://api.buzdovanicraft.com";
  var view = document.getElementById("fView");
  var titleEl = document.getElementById("fTitle");
  var leadEl = document.getElementById("fLead");
  var crumbs = document.getElementById("fCrumbs");
  var viewer = { nick: null, admin: false };

  var SERVERS = [
    { k: "hub", name: "Hub", d: "Glavni lobby i sve opšte o serveru" },
    { k: "survival", name: "Survival", d: "Preživljavanje, zaštite i ekonomija" },
    { k: "kitpvp", name: "KitPvP", d: "Borbe, kitovi i arene" },
    { k: "factions", name: "Factions", d: "Frakcije, ratovi i raid" },
    { k: "oneblock", name: "OneBlock", d: "Ostrva, blokovi i napredak" }
  ];
  var ICONS = {
    "opsta": ["M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"],
    "zalbe-igraci": ["M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z", "M12 9v4", "M12 17h.01"],
    "zalbe-staff": ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
    "predlozi": ["M9 18h6", "M10 22h4", "M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2.3h6c0-1.1.4-1.8 1-2.3A7 7 0 0 0 12 2z"],
    "konkursi": ["M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z", "M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"]
  };

  function srvOf(slug) {
    var k = String(slug).split("-")[0];
    for (var i = 0; i < SERVERS.length; i++) if (SERVERS[i].k === k) return SERVERS[i];
    return null;
  }
  function secKey(slug) { return String(slug).split("-").slice(1).join("-"); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function icon(key) {
    var ns = "http://www.w3.org/2000/svg";
    var s = document.createElementNS(ns, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    (ICONS[key] || ICONS.opsta).forEach(function (d) {
      var p = document.createElementNS(ns, "path");
      p.setAttribute("d", d);
      s.appendChild(p);
    });
    var w = el("div", "fp-sico");
    w.appendChild(s);
    return w;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function qs() {
    var o = {};
    location.search.replace(/^\?/, "").split("&").forEach(function (p) {
      if (!p) return;
      var kv = p.split("=");
      try { o[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || "").replace(/\+/g, " ")); } catch (e) {}
    });
    return o;
  }
  function url(params) {
    var s = Object.keys(params).filter(function (k) { return params[k] !== "" && params[k] != null && !(k === "page" && params[k] === 1); })
      .map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(params[k]); }).join("&");
    return "forum.html" + (s ? "?" + s : "");
  }
  function api(path, opts) {
    opts = opts || {};
    var o = { credentials: "include" };
    if (opts.body) {
      o.method = "POST";
      o.headers = { "Content-Type": "application/json" };
      o.body = JSON.stringify(opts.body);
    }
    return fetch(API + path, o)
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: "Greška servera." }; }); })
      .catch(function () { return { ok: false, error: "Nema veze sa serverom." }; })
      .then(function (d) { if (d && d.viewer) viewer = d.viewer; return d; });
  }
  function head(title, lead, parts, docTitle) {
    titleEl.textContent = title;
    leadEl.textContent = lead || "";
    leadEl.style.display = lead ? "" : "none";
    document.title = (docTitle || title) + " | Forum | Buzdovani Craft";
    clear(crumbs);
    parts.forEach(function (p, i) {
      if (i) crumbs.appendChild(document.createTextNode("  /  "));
      if (p.href) { var a = el("a", null, p.text); a.href = p.href; crumbs.appendChild(a); }
      else crumbs.appendChild(document.createTextNode(p.text));
    });
  }
  function fail(d) {
    clear(view);
    view.appendChild(el("div", "fp-empty", (d && d.error) || "Nešto nije u redu."));
  }
  function openLogin() {
    var b = document.querySelector('.auth-btn[data-tab="login"]');
    if (b) b.click();
  }
  function loginBox() {
    var b = el("div", "fp-login");
    b.appendChild(document.createTextNode("Da bi pisao na forumu, "));
    var a = el("a", null, "prijavi se");
    a.addEventListener("click", openLogin);
    b.appendChild(a);
    b.appendChild(document.createTextNode(" ili napravi nalog."));
    return b;
  }
  function pager(d, make) {
    if (!d || d.pages <= 1) return null;
    var w = el("div", "fp-pages");
    var prev = el("button", "fp-btn", "← Nazad");
    var next = el("button", "fp-btn", "Naprijed →");
    prev.disabled = d.page <= 1;
    next.disabled = d.page >= d.pages;
    prev.addEventListener("click", function () { location.href = make(d.page - 1); });
    next.addEventListener("click", function () { location.href = make(d.page + 1); });
    w.appendChild(prev);
    w.appendChild(el("span", null, "Strana " + d.page + " / " + d.pages));
    w.appendChild(next);
    return w;
  }
  function panel(title, right) {
    var p = el("div", "fp-panel");
    var h = el("div", "fp-ph");
    h.appendChild(el("span", null, title));
    h.appendChild(el("span", null, right || ""));
    p.appendChild(h);
    return p;
  }
  function secRow(c) {
    var a = el("a", "fp-row sec");
    a.href = url({ cat: c.slug });
    a.appendChild(icon(secKey(c.slug)));
    var l = el("div");
    var t = el("div", "fp-rt", c.name);
    if (c.admin_only) t.appendChild(el("span", "fp-badge", "Služba"));
    l.appendChild(t);
    l.appendChild(el("div", "fp-rs", c.descr || ""));
    a.appendChild(l);
    var n = el("div", "fp-num");
    n.appendChild(el("b", null, String(c.threads)));
    n.appendChild(el("span", null, "tema"));
    a.appendChild(n);
    return a;
  }

  /* ---------- pocetna: izbor servera ---------- */
  function showHome() {
    head("Forum", "Izaberi server i otvori sekciju koja ti treba.", [{ text: "Forum" }], "Forum");
    api("/forum/categories").then(function (d) {
      if (!d || !d.ok) return fail(d);
      clear(view);
      var stat = {}, general = [];
      d.items.forEach(function (c) {
        var s = srvOf(c.slug);
        if (/^prison-/.test(c.slug)) return; // Prison vise ne postoji
        if (!s) { general.push(c); return; }
        var o = stat[s.k] = stat[s.k] || { t: 0, n: 0 };
        o.t += c.threads; o.n += 1;
      });
      var grid = el("div", "fp-servers");
      SERVERS.forEach(function (s) {
        var o = stat[s.k] || { t: 0, n: 0 };
        var a = el("a", "fp-srv");
        a.href = url({ s: s.k });
        a.appendChild(el("div", "ico", s.name.charAt(0)));
        var b = el("div");
        b.appendChild(el("h3", null, s.name));
        b.appendChild(el("p", null, s.d));
        var sm = el("small");
        var bt = el("b", null, String(o.t));
        sm.appendChild(bt);
        sm.appendChild(document.createTextNode(" tema  ·  "));
        sm.appendChild(el("b", null, String(o.n)));
        sm.appendChild(document.createTextNode(" sekcija"));
        b.appendChild(sm);
        a.appendChild(b);
        grid.appendChild(a);
      });
      view.appendChild(grid);
      if (general.length) {
        var p = panel("Zajednica");
        general.forEach(function (c) { p.appendChild(secRow(c)); });
        view.appendChild(p);
      }
    });
  }

  /* ---------- server: sekcije ---------- */
  function showServer(k) {
    var s = null;
    SERVERS.forEach(function (x) { if (x.k === k) s = x; });
    if (!s) return showHome();
    head(s.name, s.d, [{ text: "Forum", href: "forum.html" }, { text: s.name }], s.name);
    api("/forum/categories").then(function (d) {
      if (!d || !d.ok) return fail(d);
      clear(view);
      var items = d.items.filter(function (c) { return srvOf(c.slug) === s; });
      var p = panel(s.name + " sekcije", items.length + " sekcija");
      items.forEach(function (c) { p.appendChild(secRow(c)); });
      if (!items.length) p.appendChild(el("div", "fp-empty", "Nema sekcija."));
      view.appendChild(p);
    });
  }

  /* ---------- sekcija: lista tema ---------- */
  function showThreads(cat, page) {
    api("/forum/threads?cat=" + encodeURIComponent(cat) + "&page=" + page).then(function (d) {
      if (!d || !d.ok) return fail(d);
      var s = srvOf(cat);
      var cname = (d.cat && d.cat.name) || cat;
      var parts = [{ text: "Forum", href: "forum.html" }];
      if (s) parts.push({ text: s.name, href: url({ s: s.k }) });
      parts.push({ text: cname });
      head(cname, d.cat && d.cat.descr, parts, (s ? s.name + " – " : "") + cname);
      clear(view);

      var bar = el("div", "fp-bar");
      bar.appendChild(el("span", "fp-rs", d.total + " tema"));
      var form = newThreadForm(cat);
      form.style.display = "none";
      if (!d.cat || !d.cat.admin_only || viewer.admin) {
        var nb = el("button", "fp-btn primary", "+ Nova tema");
        nb.addEventListener("click", function () {
          if (!viewer.nick) { openLogin(); return; }
          form.style.display = form.style.display === "none" ? "" : "none";
        });
        bar.appendChild(nb);
      }
      view.appendChild(bar);
      view.appendChild(form);

      var p = panel("Teme", "Odgovori  ·  Posljednje");
      d.items.forEach(function (t) {
        var a = el("a", "fp-row thr");
        a.href = url({ t: t.id });
        var l = el("div");
        var n = el("div", "fp-rt", t.title);
        if (t.pinned) n.appendChild(el("span", "fp-badge", "Zakačeno"));
        if (t.locked) n.appendChild(el("span", "fp-badge", "Zaključano"));
        l.appendChild(n);
        l.appendChild(el("div", "fp-rs", t.nick + "  ·  " + t.date));
        a.appendChild(l);
        var nm = el("div", "fp-num");
        nm.appendChild(el("b", null, String(t.replies)));
        nm.appendChild(el("span", null, "odgovora"));
        a.appendChild(nm);
        a.appendChild(el("div", "fp-last", t.last || ""));
        p.appendChild(a);
      });
      if (!d.items.length) p.appendChild(el("div", "fp-empty", "Još nema tema. Budi prvi."));
      view.appendChild(p);
      var pg = pager(d, function (n) { return url({ cat: cat, page: n }); });
      if (pg) view.appendChild(pg);
      if (!viewer.nick) view.appendChild(loginBox());
    });
  }

  function newThreadForm(cat) {
    var f = el("form", "fp-form");
    f.appendChild(el("h3", null, "Nova tema"));
    var ti = el("input"); ti.type = "text"; ti.maxLength = 120; ti.placeholder = "Naslov"; ti.required = true;
    var tx = el("textarea"); tx.maxLength = 5000; tx.placeholder = "Opiši detaljno"; tx.required = true;
    var msg = el("div", "fp-msg");
    var sb = el("button", "fp-btn primary", "Objavi"); sb.type = "submit";
    f.appendChild(ti); f.appendChild(tx); f.appendChild(msg); f.appendChild(sb);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      sb.disabled = true; msg.textContent = "";
      api("/forum/thread", { body: { cat: cat, title: ti.value, text: tx.value } }).then(function (d) {
        sb.disabled = false;
        if (d && d.ok && d.id) { location.href = url({ t: d.id }); return; }
        msg.textContent = (d && d.error) || "Nije uspjelo.";
      });
    });
    return f;
  }

  /* ---------- tema ---------- */
  function showThread(id, page) {
    api("/forum/thread?id=" + encodeURIComponent(id) + "&page=" + page).then(function (d) {
      if (!d || !d.ok) return fail(d);
      var t = d.thread;
      var s = srvOf(t.cat_slug);
      var parts = [{ text: "Forum", href: "forum.html" }];
      if (s) parts.push({ text: s.name, href: url({ s: s.k }) });
      parts.push({ text: t.cat_name, href: url({ cat: t.cat_slug }) });
      head(t.title, "", parts, t.title);
      clear(view);

      if (viewer.admin) {
        var bar = el("div", "fp-bar");
        var grp = el("div", "fp-acts");
        [[t.pinned ? "unpin" : "pin", t.pinned ? "Otkači" : "Zakači"], [t.locked ? "unlock" : "lock", t.locked ? "Otključaj" : "Zaključaj"]].forEach(function (a) {
          var b = el("button", "fp-btn", a[1]);
          b.addEventListener("click", function () {
            api("/forum/mod", { body: { id: t.id, action: a[0] } }).then(function (r) {
              if (r && r.ok) location.reload(); else alert((r && r.error) || "Nije uspjelo.");
            });
          });
          grp.appendChild(b);
        });
        bar.appendChild(grp);
        view.appendChild(bar);
      }

      d.posts.forEach(function (p) {
        var box = el("div", "fp-post");
        var au = el("div", "fp-author");
        au.appendChild(el("div", "fp-avatar", String(p.nick || "?").charAt(0).toUpperCase()));
        var w = el("div");
        w.appendChild(el("div", "nick", p.nick));
        if (p.staff) w.appendChild(el("span", "fp-badge", "Služba"));
        au.appendChild(w);
        var body = el("div", "fp-body");
        body.appendChild(el("div", "fp-meta", p.date + (p.first ? "  ·  Prva objava" : "")));
        body.appendChild(el("div", "fp-text", p.text));
        if (p.can_delete || (p.first && t.can_delete)) {
          var foot = el("div", "fp-foot fp-acts");
          var del = el("button", "fp-btn danger", p.first ? "Obriši temu" : "Obriši");
          del.addEventListener("click", function () {
            if (!confirm("Sigurno obrisati?")) return;
            api("/forum/delete", { body: { type: p.first ? "thread" : "post", id: p.first ? t.id : p.id } }).then(function (r) {
              if (!r || !r.ok) { alert((r && r.error) || "Nije uspjelo."); return; }
              if (p.first) location.href = url({ cat: t.cat_slug }); else location.reload();
            });
          });
          foot.appendChild(del);
          body.appendChild(foot);
        }
        box.appendChild(au); box.appendChild(body);
        view.appendChild(box);
      });
      var pg = pager(d, function (n) { return url({ t: id, page: n }); });
      if (pg) view.appendChild(pg);

      if (!viewer.nick) view.appendChild(loginBox());
      else if (t.locked && !viewer.admin) view.appendChild(el("div", "fp-login", "Tema je zaključana."));
      else view.appendChild(replyForm(t.id, d.pages));
    });
  }

  function replyForm(tid, pages) {
    var f = el("form", "fp-form");
    f.appendChild(el("h3", null, "Odgovori"));
    var tx = el("textarea"); tx.maxLength = 5000; tx.placeholder = "Tvoj odgovor"; tx.required = true;
    var msg = el("div", "fp-msg");
    var sb = el("button", "fp-btn primary", "Pošalji"); sb.type = "submit";
    f.appendChild(tx); f.appendChild(msg); f.appendChild(sb);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      sb.disabled = true; msg.textContent = "";
      api("/forum/reply", { body: { thread_id: tid, text: tx.value } }).then(function (d) {
        sb.disabled = false;
        if (d && d.ok) { location.href = url({ t: tid, page: pages }); return; }
        msg.textContent = (d && d.error) || "Nije uspjelo.";
      });
    });
    return f;
  }

  var q = qs();
  var page = Math.max(1, parseInt(q.page, 10) || 1);
  if (q.t && /^\d+$/.test(q.t)) showThread(q.t, page);
  else if (q.cat && /^[a-z0-9_-]{1,40}$/.test(q.cat)) showThreads(q.cat, page);
  else if (q.s && /^[a-z]{1,20}$/.test(q.s)) showServer(q.s);
  else showHome();
})();
