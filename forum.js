(function () {
  var API = "https://api.buzdovanicraft.com";
  var view = document.getElementById("fView");
  var titleEl = document.getElementById("fTitle");
  var crumbs = document.getElementById("fCrumbs");
  var viewer = { nick: null, admin: false };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var GROUPS = { hub: "Hub", kitpvp: "KitPvP", factions: "Factions", prison: "Prison" };
  function grpOf(slug) { var k = String(slug).split("-")[0]; return GROUPS[k] || null; }
  function fullName(slug, name) { var g = grpOf(slug); return g ? g + " \u2013 " + name : name; }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function qs() {
    var o = {};
    location.search.replace(/^\?/, "").split("&").forEach(function (p) {
      if (!p) return;
      var kv = p.split("=");
      o[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || "").replace(/\+/g, " "));
    });
    return o;
  }
  function url(params) {
    var s = Object.keys(params).filter(function (k) { return params[k] !== "" && params[k] != null; })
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
  function setCrumbs(parts) {
    clear(crumbs);
    parts.forEach(function (p, i) {
      if (i) crumbs.appendChild(document.createTextNode(" / "));
      if (p.href) { var a = el("a", null, p.text); a.href = p.href; crumbs.appendChild(a); }
      else crumbs.appendChild(document.createTextNode(p.text));
    });
  }
  function fail(d) {
    clear(view);
    view.appendChild(el("div", "fp-empty", (d && d.error) || "Nešto nije u redu."));
  }
  function loginBox() {
    var b = el("div", "fp-login");
    b.appendChild(document.createTextNode("Da bi pisao na forumu, "));
    var a = el("a", null, "prijavi se");
    a.addEventListener("click", function () {
      var btn = document.querySelector('.auth-btn[data-tab="login"]');
      if (btn) btn.click();
    });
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

  /* ---------- kategorije ---------- */
  function showCategories() {
    titleEl.textContent = "Forum";
    document.title = "Forum | Buzdovani Craft";
    setCrumbs([{ text: "Forum" }]);
    api("/forum/categories").then(function (d) {
      if (!d || !d.ok) return fail(d);
      clear(view);
      var order = [null, "Hub", "KitPvP", "Factions", "Prison"];
      var by = {};
      d.items.forEach(function (c) { var g = grpOf(c.slug) || ""; (by[g] = by[g] || []).push(c); });
      order.forEach(function (gname) {
        var items = by[gname || ""];
        if (!items) return;
        view.appendChild(el("h2", "fp-group", gname || "Opšte"));
        var list = el("div", "fp-list");
        items.forEach(function (c) {
          var a = el("a", "fp-item");
          a.href = url({ cat: c.slug });
          var l = el("div");
          var n = el("div", "fp-name", c.name);
          if (c.admin_only) n.appendChild(el("span", "fp-badge", "Služba"));
          l.appendChild(n);
          l.appendChild(el("div", "fp-sub", c.descr || ""));
          var s = el("div", "fp-stat");
          s.appendChild(el("b", null, String(c.threads)));
          s.appendChild(document.createTextNode("tema"));
          if (c.last) s.appendChild(el("div", null, "posljednje: " + c.last));
          a.appendChild(l); a.appendChild(s);
          list.appendChild(a);
        });
        view.appendChild(list);
      });
      if (!d.items.length) view.appendChild(el("div", "fp-empty", "Nema kategorija."));
    });
  }

  /* ---------- lista tema ---------- */
  function showThreads(cat, page) {
    api("/forum/threads?cat=" + encodeURIComponent(cat) + "&page=" + page).then(function (d) {
      if (!d || !d.ok) return fail(d);
      var cname = fullName(cat, (d.cat && d.cat.name) || cat);
      titleEl.textContent = cname;
      document.title = cname + " | Forum | Buzdovani Craft";
      setCrumbs([{ text: "Forum", href: "forum.html" }, { text: cname }]);
      clear(view);

      var bar = el("div", "fp-bar");
      bar.appendChild(el("span", "fp-sub", d.total + " tema"));
      var canPost = viewer.nick && (!d.cat || !d.cat.admin_only || viewer.admin);
      var nb = el("button", "fp-btn primary", "Nova tema");
      nb.addEventListener("click", function () {
        if (!viewer.nick) { var b = document.querySelector('.auth-btn[data-tab="login"]'); if (b) b.click(); return; }
        form.style.display = form.style.display === "none" ? "" : "none";
      });
      if (!d.cat || !d.cat.admin_only || viewer.admin) bar.appendChild(nb);
      view.appendChild(bar);

      var form = newThreadForm(cat);
      form.style.display = "none";
      view.appendChild(form);

      var list = el("div", "fp-list");
      d.items.forEach(function (t) {
        var a = el("a", "fp-item");
        a.href = url({ t: t.id });
        var l = el("div");
        var n = el("div", "fp-name", t.title);
        if (t.pinned) n.appendChild(el("span", "fp-badge", "Zakačeno"));
        if (t.locked) n.appendChild(el("span", "fp-badge", "Zaključano"));
        l.appendChild(n);
        l.appendChild(el("div", "fp-sub", t.nick + " · " + t.date));
        var s = el("div", "fp-stat");
        s.appendChild(el("b", null, String(t.replies)));
        s.appendChild(document.createTextNode("odgovora"));
        if (t.last) s.appendChild(el("div", null, t.last));
        a.appendChild(l); a.appendChild(s);
        list.appendChild(a);
      });
      if (!d.items.length) list.appendChild(el("div", "fp-empty", "Još nema tema. Budi prvi."));
      view.appendChild(list);
      var p = pager(d, function (n) { return url({ cat: cat, page: n }); });
      if (p) view.appendChild(p);
      if (!viewer.nick) view.appendChild(loginBox());
    });
  }

  function newThreadForm(cat) {
    var f = el("form", "fp-form");
    f.appendChild(el("h3", null, "Nova tema"));
    var ti = el("input"); ti.type = "text"; ti.maxLength = 120; ti.placeholder = "Naslov"; ti.required = true;
    var tx = el("textarea"); tx.maxLength = 5000; tx.placeholder = "Tekst"; tx.required = true;
    var msg = el("div", "fp-msg");
    var sb = el("button", "fp-btn primary", "Objavi"); sb.type = "submit";
    f.appendChild(ti); f.appendChild(tx); f.appendChild(msg); f.appendChild(sb);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      sb.disabled = true; msg.className = "fp-msg"; msg.textContent = "";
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
      titleEl.textContent = t.title;
      document.title = t.title + " | Forum | Buzdovani Craft";
      setCrumbs([{ text: "Forum", href: "forum.html" }, { text: fullName(t.cat_slug, t.cat_name), href: url({ cat: t.cat_slug }) }, { text: t.title }]);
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

      var list = el("div", "fp-list");
      d.posts.forEach(function (p) {
        var box = el("div", "fp-post" + (p.first ? " first" : ""));
        var m = el("div", "fp-meta");
        m.appendChild(el("span", "nick", p.nick));
        if (p.staff) m.appendChild(el("span", "fp-badge", "Služba"));
        m.appendChild(el("span", null, p.date));
        box.appendChild(m);
        box.appendChild(el("div", "fp-text", p.text));
        if (p.can_delete || (p.first && t.can_delete)) {
          var acts = el("div", "fp-acts");
          var del = el("button", "fp-btn danger", p.first ? "Obriši temu" : "Obriši");
          del.addEventListener("click", function () {
            if (!confirm("Sigurno obrisati?")) return;
            api("/forum/delete", { body: { type: p.first ? "thread" : "post", id: p.first ? t.id : p.id } }).then(function (r) {
              if (!r || !r.ok) { alert((r && r.error) || "Nije uspjelo."); return; }
              if (p.first) location.href = url({ cat: t.cat_slug }); else location.reload();
            });
          });
          acts.appendChild(del);
          box.appendChild(acts);
        }
        list.appendChild(box);
      });
      view.appendChild(list);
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
      sb.disabled = true; msg.className = "fp-msg"; msg.textContent = "";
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
  else showCategories();
})();
