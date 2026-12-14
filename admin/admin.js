/* لوحة تحكم نوفمبر — تحرير مرئي للموقع + حفظ عبر GitHub */
(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const REPO = "suad8/novmbrugc";
  const API = "https://api.github.com";
  const KEY_TOKEN = "nov-gh-token";
  const KEY_DRAFT = "nov-draft";
  const AR = "٠١٢٣٤٥٦٧٨٩";
  const arNum = (n) => String(n).replace(/\d/g, (d) => AR[d]);

  const ifr = $("#preview");
  const statusEl = $("#status");
  let content = null;
  let savedStr = "";
  let sel = null;
  let doc = null;
  let NC = null;
  let token = localStorage.getItem(KEY_TOKEN) || "";

  const TAGS = { h1: "عنوان رئيسي", h2: "عنوان", h3: "عنوان فرعي", h4: "عنوان صغير", p: "فقرة", a: "رابط/زر", button: "زر", li: "عنصر قائمة", span: "نص", section: "قسم", div: "صندوق", article: "بطاقة", figure: "صورة/شكل", svg: "أيقونة", ul: "قائمة", ol: "قائمة", header: "الترويسة", footer: "التذييل", small: "نص صغير", b: "نص عريض", label: "عنوان حقل", legend: "عنوان حقل", s: "نص مشطوب", i: "عنصر" };
  const SECTIONS = { top: "الغلاف", "ticker-band": "الشريط المائل", partners: "شركاء النجاح", highlights: "ملخّص الخدمات", story: "القصة", services: "أبرز خدماتنا", photo: "التصوير", values: "القيم", campaign: "النطاق الأزرق", contact: "التواصل" };
  const BRAND = [["#111111", "حبر"], ["#FFFFFF", "أبيض"], ["#EDEBE6", "ورق"], ["#5E5E5A", "حديد"], ["#1F4BD8", "أزرق"]];

  const setStatus = (msg, cls = "") => { statusEl.textContent = msg; statusEl.className = "status " + cls; };
  const dirty = () => JSON.stringify(content, null, 2) !== savedStr;
  const refreshStatus = () => { if (!statusEl.classList.contains("err") && !statusEl.classList.contains("ok")) setStatus(dirty() ? "● تغييرات غير محفوظة" : ""); };

  /* ---------- بيانات التحرير ---------- */
  const normalize = (c) => {
    c = c && typeof c === "object" ? c : {};
    c.version = 1;
    c.settings = Object.assign({ title: "", description: "", whatsapp: "" }, c.settings || {});
    c.settings.social = Object.assign({ instagram: "", x: "", tiktok: "", snapchat: "", email: "", phone: "" }, c.settings.social || {});
    c.order = Array.isArray(c.order) ? c.order : [];
    c.edits = c.edits && typeof c.edits === "object" ? c.edits : {};
    return c;
  };
  const edit = (p) => (content.edits[p] = content.edits[p] || {});
  const tidy = (p) => {
    const e = content.edits[p];
    if (!e) return;
    if (e.t && !Object.keys(e.t).length) delete e.t;
    if (e.style && !Object.keys(e.style).length) delete e.style;
    if (!e.hidden) delete e.hidden;
    if (!e.href) delete e.href;
    if (!Object.keys(e).length) delete content.edits[p];
  };
  const persist = () => {
    localStorage.setItem(KEY_DRAFT, JSON.stringify(content));
    statusEl.className = "status";
    $("#chgCount").textContent = arNum(Object.keys(content.edits).length);
    refreshStatus();
    if (!$("#pane-chg").hidden) renderChanges();
  };

  /* ---------- أدوات ---------- */
  const rgbToHex = (rgb) => {
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(rgb || "");
    if (!m || (m[4] !== undefined && +m[4] === 0)) return null;
    return "#" + [m[1], m[2], m[3]].map((n) => (+n).toString(16).padStart(2, "0")).join("");
  };
  const describe = (el) => TAGS[el.tagName.toLowerCase()] || el.tagName.toLowerCase();
  const snippet = (el) => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 46);
  const pathOf = (el) => NC.pathOf(el);

  /* ---------- لوحة العنصر ---------- */
  const paneEl = $("#pane-el");
  const select = (el) => {
    if (sel) sel.removeAttribute("data-nov-sel");
    sel = el;
    if (sel) sel.setAttribute("data-nov-sel", "");
    renderElement();
  };

  const colorRow = (label, prop, brandOnly) => {
    const cs = doc.defaultView.getComputedStyle(sel);
    const cur = (content.edits[pathOf(sel)]?.style || {})[prop];
    const base = rgbToHex(cs[prop]) || (prop === "color" ? "#111111" : "#ffffff");
    const sw = BRAND.map(([c, n]) => `<button type="button" class="sw" data-sw="${prop}" data-c="${c}" style="background:${c}" title="${n}" aria-label="${n}"></button>`).join("");
    return `<label class="f">${label}</label><div class="row"><input type="color" data-color="${prop}" value="${cur || base}">${sw}<button type="button" class="btn btn--line btn--sm" data-clear="${prop}">إزالة</button></div>`;
  };

  function renderElement() {
    if (!sel) { paneEl.innerHTML = '<div class="empty">انقر على أي عنصر في الموقع (نص، زر، عنوان، قسم) وتظهر هنا أدوات تعديله.</div>'; return; }
    const p = pathOf(sel);
    const e = content.edits[p] || {};
    const cs = doc.defaultView.getComputedStyle(sel);
    let html = `<h3>${describe(sel)}</h3><div class="crumb">${p.replace(/:nth-child\((\d+)\)/g, "[$1]").replace(/>/g, " › ")}</div>
      <div class="row"><button type="button" class="btn btn--line btn--sm" id="elParent">تحديد العنصر الأب ↑</button><button type="button" class="btn btn--line btn--sm" id="elReset">تراجع عن كل تعديلات العنصر</button></div>`;
    const nodes = Array.from(sel.childNodes).map((n, i) => [n, i]).filter(([n]) => n.nodeType === 3 && n.nodeValue.trim());
    if (nodes.length) {
      html += "<h4>النص</h4>";
      nodes.forEach(([n, i]) => { html += `<textarea class="in" data-node="${i}" rows="2">${n.nodeValue.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;")}</textarea>`; });
    } else {
      html += '<p class="muted" style="margin-top:12px">هذا العنصر ما فيه نص مباشر. اختر عنصرًا بداخله، أو غيّر شكله من الأسفل.</p>';
    }
    if (sel.tagName === "A") html += `<label class="f">الرابط (href)</label><input class="in en" dir="ltr" id="elHref" value="${(e.href || sel.getAttribute("href") || "").replace(/"/g, "&quot;")}">`;
    html += "<h4>الشكل</h4>" + colorRow("لون النص", "color") + colorRow("لون الخلفية", "backgroundColor");
    const fs = (e.style || {}).fontSize || "";
    html += `<label class="f">حجم الخط (بكسل) <span class="muted">الحالي: ${Math.round(parseFloat(cs.fontSize))}</span></label><div class="row"><input class="in" style="width:110px;margin:0" type="number" min="8" max="240" id="elFs" value="${parseFloat(fs) || ""}" placeholder="تلقائي"><button type="button" class="btn btn--line btn--sm" data-clear="fontSize">إزالة</button></div>`;
    const fw = (e.style || {}).fontWeight || "";
    html += `<label class="f">سماكة الخط</label><select class="in" id="elFw"><option value="">تلقائي</option>${[["400", "عادي"], ["700", "عريض"], ["900", "عريض جدًا"]].map(([v, n]) => `<option value="${v}"${fw === v ? " selected" : ""}>${n}</option>`).join("")}</select>`;
    const ta = (e.style || {}).textAlign || "";
    html += `<label class="f">المحاذاة</label><select class="in" id="elTa"><option value="">تلقائي</option>${[["right", "يمين"], ["center", "وسط"], ["left", "يسار"]].map(([v, n]) => `<option value="${v}"${ta === v ? " selected" : ""}>${n}</option>`).join("")}</select>`;
    html += `<label class="chk"><input type="checkbox" id="elHide"${e.hidden ? " checked" : ""}> إخفاء هذا العنصر من الموقع</label>`;
    paneEl.innerHTML = html;

    $("#elParent").onclick = () => { if (sel.parentElement && sel.parentElement !== doc.body) select(sel.parentElement); };
    $("#elReset").onclick = () => { revert(p); renderElement(); };
    $$("textarea[data-node]", paneEl).forEach((ta2) => ta2.addEventListener("input", () => {
      const i = +ta2.dataset.node, n = sel.childNodes[i];
      if (n.__orig === undefined) n.__orig = n.nodeValue;
      const pre = (n.__orig.match(/^\s*/) || [""])[0], post = (n.__orig.match(/\s*$/) || [""])[0];
      n.nodeValue = pre + ta2.value + post;
      const ed = edit(p); ed.t = ed.t || {};
      if (n.nodeValue === n.__orig) delete ed.t[i]; else ed.t[i] = n.nodeValue;
      tidy(p); persist();
    }));
    const href = $("#elHref");
    if (href) href.addEventListener("input", () => {
      if (sel.__origHref === undefined) sel.__origHref = sel.getAttribute("href");
      sel.setAttribute("href", href.value);
      const ed = edit(p); ed.href = href.value === sel.__origHref ? "" : href.value; tidy(p); persist();
    });
    const setStyle = (prop, val) => {
      const ed = edit(p); ed.style = ed.style || {};
      if (val) { sel.style[prop] = val; ed.style[prop] = val; } else { sel.style[prop] = ""; delete ed.style[prop]; }
      tidy(p); persist();
    };
    $$("[data-color]", paneEl).forEach((i) => i.addEventListener("input", () => setStyle(i.dataset.color, i.value)));
    $$("[data-sw]", paneEl).forEach((b) => b.addEventListener("click", () => { setStyle(b.dataset.sw, b.dataset.c); renderElement(); }));
    $$("[data-clear]", paneEl).forEach((b) => b.addEventListener("click", () => { setStyle(b.dataset.clear, ""); renderElement(); }));
    $("#elFs").addEventListener("input", (ev) => setStyle("fontSize", ev.target.value ? ev.target.value + "px" : ""));
    $("#elFw").addEventListener("change", (ev) => setStyle("fontWeight", ev.target.value));
    $("#elTa").addEventListener("change", (ev) => setStyle("textAlign", ev.target.value));
    $("#elHide").addEventListener("change", (ev) => {
      const ed = edit(p); ed.hidden = ev.target.checked;
      sel.style.opacity = ev.target.checked ? ".25" : (ed.style && ed.style.opacity) || "";
      sel.style.outline = ev.target.checked ? "2px dashed #1F4BD8" : "";
      tidy(p); persist();
    });
  }

  function revert(p) {
    const el = NC.byPath(p);
    const e = content.edits[p];
    if (el && e) {
      Object.keys(e.t || {}).forEach((i) => { const n = el.childNodes[i]; if (n && n.__orig !== undefined) n.nodeValue = n.__orig; });
      Object.keys(e.style || {}).forEach((k) => { el.style[k] = ""; });
      if (e.href && el.__origHref != null) el.setAttribute("href", el.__origHref);
      if (e.hidden) { el.style.opacity = ""; el.style.outline = ""; }
    }
    delete content.edits[p];
    persist();
  }

  /* ---------- عام ---------- */
  function renderGeneral() {
    const S = content.settings, soc = S.social;
    const f = (id, label, val, ph, ltr) => `<label class="f">${label}</label><input class="in${ltr ? " en" : ""}" ${ltr ? 'dir="ltr"' : ""} data-set="${id}" value="${(val || "").replace(/"/g, "&quot;")}" placeholder="${ph || ""}">`;
    $("#pane-gen").innerHTML = `<h3>إعدادات الموقع</h3><p class="muted">تظهر بعد النشر.</p>
      ${f("whatsapp", "رقم الواتساب (بصيغة دولية بدون +)", S.whatsapp, "9665XXXXXXXX", true)}
      ${f("title", "عنوان الصفحة (يظهر في تبويب المتصفح وقوقل)", S.title, "نوفمبر | وكالة تسويق")}
      <label class="f">وصف الموقع (قوقل ومشاركة الروابط)</label><textarea class="in" data-set="description" rows="3">${(S.description || "").replace(/</g, "&lt;")}</textarea>
      <h4>حسابات التواصل (تظهر في التذييل إذا عبّيتها)</h4>
      ${f("s.instagram", "انستقرام", soc.instagram, "اسم الحساب أو الرابط", true)}
      ${f("s.x", "إكس (تويتر)", soc.x, "اسم الحساب أو الرابط", true)}
      ${f("s.tiktok", "تيك توك", soc.tiktok, "اسم الحساب أو الرابط", true)}
      ${f("s.snapchat", "سناب شات", soc.snapchat, "اسم الحساب أو الرابط", true)}
      ${f("s.email", "البريد الإلكتروني", soc.email, "name@example.com", true)}
      ${f("s.phone", "رقم الاتصال", soc.phone, "+9665XXXXXXXX", true)}`;
    $$("[data-set]", $("#pane-gen")).forEach((i) => i.addEventListener("input", () => {
      const k = i.dataset.set;
      if (k.startsWith("s.")) content.settings.social[k.slice(2)] = i.value.trim(); else content.settings[k] = i.value.trim();
      persist();
    }));
  }

  /* ---------- الأقسام ---------- */
  function sectionIds() {
    const dom = Array.from(doc.querySelectorAll("#main > section, #main > div[id]")).map((n) => n.id).filter(Boolean);
    const o = content.order.filter((id) => dom.includes(id));
    dom.forEach((id) => { if (!o.includes(id)) o.push(id); });
    return o;
  }
  function renderSections() {
    const ids = sectionIds();
    $("#pane-sec").innerHTML = `<h3>ترتيب الأقسام وإظهارها</h3><p class="muted">الترتيب الجديد يظهر في الموقع بعد النشر (المعاينة هنا تبقى بالترتيب الأصلي).</p><ul class="list">${ids.map((id, i) => {
      const el = doc.getElementById(id), hid = (content.edits[pathOf(el)] || {}).hidden;
      return `<li><span><b>${arNum(i + 1)}. ${SECTIONS[id] || id}</b><small>#${id}</small></span>
        <button type="button" class="btn btn--line btn--sm" data-go="${id}" aria-label="اذهب للقسم">عرض</button>
        <button type="button" class="btn btn--line btn--sm" data-up="${i}" ${i === 0 ? "disabled" : ""} aria-label="أعلى">↑</button>
        <button type="button" class="btn btn--line btn--sm" data-dn="${i}" ${i === ids.length - 1 ? "disabled" : ""} aria-label="أسفل">↓</button>
        <button type="button" class="btn btn--sm${hid ? "" : " btn--line"}" data-vis="${id}">${hid ? "مخفي" : "ظاهر"}</button></li>`;
    }).join("")}</ul>`;
    const pane = $("#pane-sec");
    const move = (i, d) => { const a = sectionIds(); const [x] = a.splice(i, 1); a.splice(i + d, 0, x); content.order = a; persist(); renderSections(); };
    $$("[data-up]", pane).forEach((b) => b.onclick = () => move(+b.dataset.up, -1));
    $$("[data-dn]", pane).forEach((b) => b.onclick = () => move(+b.dataset.dn, 1));
    $$("[data-go]", pane).forEach((b) => b.onclick = () => doc.getElementById(b.dataset.go).scrollIntoView({ behavior: "smooth", block: "start" }));
    $$("[data-vis]", pane).forEach((b) => b.onclick = () => {
      const el = doc.getElementById(b.dataset.vis), p = pathOf(el), ed = edit(p);
      ed.hidden = !ed.hidden;
      el.style.opacity = ed.hidden ? ".25" : ""; el.style.outline = ed.hidden ? "2px dashed #1F4BD8" : "";
      tidy(p); persist(); renderSections();
    });
  }

  /* ---------- التغييرات ---------- */
  function renderChanges() {
    const keys = Object.keys(content.edits);
    const pane = $("#pane-chg");
    if (!keys.length) { pane.innerHTML = '<div class="empty">ما في تعديلات على العناصر بعد.</div>'; return; }
    pane.innerHTML = `<h3>التعديلات (${arNum(keys.length)})</h3><ul class="list">${keys.map((p, i) => {
      const e = content.edits[p], el = NC.byPath(p);
      const what = [e.t ? "نص" : "", e.style ? "شكل" : "", e.hidden ? "إخفاء" : "", e.href ? "رابط" : ""].filter(Boolean).join(" + ");
      const txt = e.t ? Object.values(e.t)[0].trim().slice(0, 40) : el ? snippet(el) : "(العنصر ما عاد موجود)";
      return `<li><span><b>${txt || "—"}</b><small>${what} · ${p.split(">").slice(-2).join(">")}</small></span><button type="button" class="btn btn--line btn--sm" data-show="${i}">عرض</button><button type="button" class="btn btn--line btn--sm" data-undo="${i}">تراجع</button></li>`;
    }).join("")}</ul>`;
    $$("[data-show]", pane).forEach((b) => b.onclick = () => { const el = NC.byPath(keys[+b.dataset.show]); if (el) { el.scrollIntoView({ block: "center" }); select(el); tab("el"); } });
    $$("[data-undo]", pane).forEach((b) => b.onclick = () => { revert(keys[+b.dataset.undo]); renderChanges(); if (sel) renderElement(); });
  }

  /* ---------- التبويبات والمعاينة ---------- */
  const tab = (name) => {
    $$(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
    ["el", "gen", "sec", "chg"].forEach((n) => { $("#pane-" + n).hidden = n !== name; });
    if (name === "gen") renderGeneral();
    if (name === "sec") renderSections();
    if (name === "chg") renderChanges();
  };
  $$(".tabs button").forEach((b) => b.addEventListener("click", () => tab(b.dataset.tab)));
  $$("[data-vp]").forEach((b) => b.addEventListener("click", () => {
    $$("[data-vp]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    $("#frameBox").classList.toggle("is-mobile", b.dataset.vp === "mobile");
  }));

  function attach() {
    doc = ifr.contentDocument; NC = ifr.contentWindow.NovContent;
    const st = doc.createElement("style");
    st.textContent = `[data-nov-sel]{outline:3px solid #1F4BD8!important;outline-offset:2px!important}
      body *:hover{outline:1.5px dashed rgba(31,75,216,.75);outline-offset:1px}body{cursor:crosshair}a,button,input,textarea{cursor:crosshair}`;
    doc.head.appendChild(st);
    doc.addEventListener("click", (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      let t = ev.target;
      if (t.closest && t.closest("svg") && t.tagName !== "svg") t = t.closest("svg");
      if (t === doc.documentElement || t === doc.body) { select(null); return; }
      select(t); tab("el");
    }, true);
    doc.addEventListener("submit", (ev) => ev.preventDefault(), true);
    $("#hint").textContent = "انقر على أي نص أو زر أو قسم في الموقع لتعدّله";
    renderElement();
    $("#chgCount").textContent = arNum(Object.keys(content.edits).length);
  }
  ifr.addEventListener("load", () => {
    let n = 0;
    const wait = setInterval(() => {
      const d = ifr.contentDocument;
      if ((d && d.documentElement.classList.contains("editing") && ifr.contentWindow.NovContent) || ++n > 60) { clearInterval(wait); if (n <= 60) attach(); }
    }, 100);
  });

  /* ---------- GitHub ---------- */
  const gh = (path, opt = {}) => fetch(API + path, Object.assign({}, opt, { headers: Object.assign({ Accept: "application/vnd.github+json", Authorization: "Bearer " + token, "X-GitHub-Api-Version": "2022-11-28" }, opt.headers || {}) }));
  const b64 = (s) => btoa(unescape(encodeURIComponent(s)));

  async function save() {
    if (!token) { $("#login").hidden = false; return; }
    const btn = $("#btnSave");
    btn.disabled = true; setStatus("جاري الحفظ…");
    try {
      const r = await gh("/repos/" + REPO);
      if (r.status === 401 || r.status === 403 || r.status === 404) throw new Error("المفتاح غير صالح أو ما عنده صلاحية على المستودع");
      const branch = (await r.json()).default_branch;
      const body = JSON.stringify(content, null, 2) + "\n";
      const getSha = async () => {
        const g = await gh(`/repos/${REPO}/contents/content.json?ref=${encodeURIComponent(branch)}`);
        return g.status === 404 ? undefined : (await g.json()).sha;
      };
      let sha = await getSha(), res;
      for (let k = 0; k < 2; k++) {
        res = await gh(`/repos/${REPO}/contents/content.json`, { method: "PUT", body: JSON.stringify({ message: "تحديث المحتوى من لوحة التحكم", content: b64(body), sha, branch }) });
        if (res.status !== 409 && res.status !== 422) break;
        sha = await getSha();
      }
      if (!res.ok) throw new Error("تعذّر الحفظ (" + res.status + ")");
      savedStr = JSON.stringify(content, null, 2);
      setStatus("✓ تم الحفظ — يظهر في الموقع خلال دقيقة تقريبًا", "ok");
      setTimeout(() => { statusEl.className = "status"; refreshStatus(); }, 6000);
    } catch (e) {
      setStatus("✗ " + (e.message || "فشل الحفظ"), "err");
      if (/المفتاح/.test(e.message || "")) { localStorage.removeItem(KEY_TOKEN); token = ""; $("#btnLogout").hidden = true; }
    } finally { btn.disabled = false; }
  }
  $("#btnSave").addEventListener("click", save);
  $("#btnLogout").addEventListener("click", () => { localStorage.removeItem(KEY_TOKEN); token = ""; $("#btnLogout").hidden = true; setStatus("تم تسجيل الخروج"); });
  $("#btnSkip").addEventListener("click", () => { $("#login").hidden = true; });
  $("#btnLogin").addEventListener("click", async () => {
    const t = $("#tokenInput").value.trim(), err = $("#loginErr");
    err.textContent = "";
    if (!t) { err.textContent = "الصق المفتاح أول."; return; }
    token = t;
    try {
      const r = await gh("/repos/" + REPO);
      if (!r.ok) throw new Error();
      const j = await r.json();
      if (!(j.permissions && j.permissions.push)) throw new Error("push");
      localStorage.setItem(KEY_TOKEN, t);
      $("#login").hidden = true; $("#btnLogout").hidden = false; $("#tokenInput").value = "";
      setStatus("تم الربط ✓", "ok"); setTimeout(() => { statusEl.className = "status"; refreshStatus(); }, 3000);
    } catch (e) {
      token = "";
      err.textContent = e.message === "push" ? "المفتاح يقرأ فقط. لازم صلاحية Contents: Read and write." : "المفتاح غير صحيح أو ما عنده وصول للمستودع.";
    }
  });
  window.addEventListener("beforeunload", (e) => { if (content && dirty()) { e.preventDefault(); e.returnValue = ""; } });

  /* ---------- البداية ---------- */
  (async () => {
    let server = null;
    try { const r = await fetch("../content.json", { cache: "no-cache" }); if (r.ok) server = await r.json(); } catch (_) { /* لا يوجد */ }
    server = normalize(server);
    savedStr = JSON.stringify(server, null, 2);
    let draft = null;
    try { draft = JSON.parse(localStorage.getItem(KEY_DRAFT)); } catch (_) { /* لا شيء */ }
    content = server;
    if (draft && JSON.stringify(normalize(draft), null, 2) !== savedStr && confirm("عندك تعديلات غير محفوظة من المرة الماضية. تبي تكمل عليها؟")) content = normalize(draft);
    localStorage.setItem(KEY_DRAFT, JSON.stringify(content));
    ifr.src = "../index.html?edit=1&draft=1";
    if (!token) $("#login").hidden = false; else $("#btnLogout").hidden = false;
    refreshStatus();
  })();
})();
