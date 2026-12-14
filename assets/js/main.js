/* نوفمبر — حركة الموقع (GSAP + ScrollTrigger) */
(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ==========================================================================
     المحتوى القابل للتعديل من لوحة التحكم (content.json)
     edits[path] = { t: {nodeIndex: "نص"}, hidden, href, style:{...} }
     settings = { title, description, whatsapp, social:{...} }   order = [ids]
     ========================================================================== */
  const pathOf = (el) => {
    const parts = [];
    while (el && el !== document.body) {
      const i = Array.prototype.indexOf.call(el.parentNode.children, el) + 1;
      parts.unshift(el.tagName.toLowerCase() + ":nth-child(" + i + ")");
      el = el.parentNode;
    }
    return parts.join(">");
  };
  const byPath = (p) => { try { return document.querySelector("body>" + p); } catch (_) { return null; } };

  const SOCIAL = [
    ["instagram", "انستقرام", "https://instagram.com/"], ["x", "إكس", "https://x.com/"], ["tiktok", "تيك توك", "https://tiktok.com/@"],
    ["snapchat", "سناب شات", "https://snapchat.com/add/"], ["email", "البريد", "mailto:"], ["phone", "الجوال", "tel:"],
  ];

  const applyContent = (c, editing) => {
    if (!c) return;
    const S = c.settings || {};
    const meta = (sel, v) => { const m = $(sel); if (m && v) m.setAttribute("content", v); };
    if (S.title) { document.title = S.title; meta('meta[property="og:title"]', S.title); }
    if (S.description) { meta('meta[name="description"]', S.description); meta('meta[property="og:description"]', S.description); }
    if (S.whatsapp) meta('meta[name="whatsapp-number"]', String(S.whatsapp).replace(/\D/g, ""));

    Object.entries(c.edits || {}).forEach(([p, e]) => {
      const el = byPath(p);
      if (!el) return;
      if (e.t) Object.entries(e.t).forEach(([i, txt]) => {
        const n = el.childNodes[i];
        if (n && n.nodeType === 3) { if (n.__orig === undefined) n.__orig = n.nodeValue; n.nodeValue = txt; }
      });
      if (e.href && el.tagName === "A") el.setAttribute("href", e.href);
      if (e.style) Object.entries(e.style).forEach(([k, v]) => { el.style[k] = v; });
      if (e.hidden) {
        if (editing) { el.style.opacity = ".25"; el.style.outline = "2px dashed #1F4BD8"; } else el.style.display = "none";
      }
    });

    /* روابط التواصل في التذييل */
    const soc = S.social || {};
    const box = $("#social");
    if (box) {
      const ul = $("ul", box);
      ul.innerHTML = "";
      SOCIAL.forEach(([k, label, base]) => {
        let v = (soc[k] || "").trim();
        if (!v) return;
        const href = /^(https?:|mailto:|tel:)/.test(v) ? v : base + v.replace(/^@/, "");
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = href; a.textContent = label; a.rel = "noopener"; if (/^https?:/.test(href)) a.target = "_blank";
        li.appendChild(a); ul.appendChild(li);
      });
      box.hidden = !ul.children.length;
      const lead = box.parentNode;
      if (lead) lead.classList.toggle("has-social", !box.hidden);
    }

    /* ترتيب الأقسام (في الموقع الحقيقي فقط) */
    if (!editing && Array.isArray(c.order)) {
      const main = $("#main");
      c.order.forEach((id) => { const n = document.getElementById(id); if (n && n.parentNode === main) main.appendChild(n); });
    }
  };

  const loadContent = async () => {
    const q = new URLSearchParams(location.search);
    if (q.has("draft")) { try { return JSON.parse(localStorage.getItem("nov-draft")); } catch (_) { /* تجاهل */ } }
    try {
      const r = await fetch("content.json", { cache: "no-cache" });
      if (r.ok) return await r.json();
    } catch (_) { /* لا يوجد ملف: نكمل بالنص الأصلي */ }
    return null;
  };
  window.NovContent = { pathOf, byPath, applyContent, SOCIAL };

  const boot = () => {
  document.documentElement.classList.add("js");
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- سنة التذييل بالأرقام العربية ---------- */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Intl.NumberFormat("ar-SA", { useGrouping: false }).format(new Date().getFullYear());

  /* ---------- شريط التنقل ---------- */
  const nav = $("#nav");
  const toggle = $(".nav__toggle");
  const panel = $("#panel");
  const navH = () => nav.offsetHeight;

  const onScrollNav = () => nav.classList.toggle("is-stuck", window.scrollY > 90);
  window.addEventListener("scroll", onScrollNav, { passive: true });
  onScrollNav();

  const setMenu = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    panel.classList.toggle("is-open", open);
  };
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  panel.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  /* تمييز الرابط النشط */
  const links = $$(".nav__links a");
  ["story", "services", "photo", "values", "contact"].forEach((id) => {
    const sec = document.getElementById(id);
    if (!sec) return;
    ScrollTrigger.create({
      trigger: sec, start: "top 45%", end: "bottom 45%",
      onToggle: (self) => {
        if (!self.isActive) return;
        links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + id));
      },
    });
  });

  /* ---------- تقسيم العناوين إلى كلمات (الكلمة كاملة حتى لا ينكسر الاتصال بين الحروف) ---------- */
  const splitWords = (el) => {
    const text = el.textContent.trim();
    el.setAttribute("aria-label", text);
    el.innerHTML = text.split(/\s+/).map((w) => `<span class="w" aria-hidden="true"><span>${w}</span></span>`).join(" ");
  };

  /* ---------- الحركة ---------- */
  /* ---------- الخدمات: شريط بطاقات لا نهائي (نسخ تكرار) ---------- */
  const svcStage = $("#svcStage");
  const svcTrack = $("#svcGrid");
  if (svcStage && svcTrack) {
    const originals = $$(".svc__card", svcTrack);
    for (let k = 0; k < 2; k++) {
      originals.forEach((c) => {
        const n = c.cloneNode(true);
        n.removeAttribute("id");
        n.removeAttribute("role");
        n.setAttribute("aria-hidden", "true");
        n.setAttribute("inert", "");
        n.classList.add("is-clone");
        svcTrack.appendChild(n);
      });
    }
  }

  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    gsap.defaults({ ease: "power3.out" });

    $$("[data-lines]").forEach(splitWords);

    /* شريط تقدّم القراءة */
    gsap.fromTo("#progress", { scaleX: 0 }, {
      scaleX: 1, ease: "none", transformOrigin: "right center",
      scrollTrigger: { start: 0, end: "max", scrub: 0.2 },
    });

    /* الغلاف: تايملاين واحد */
    const hero = gsap.timeline({ delay: 0.1 });
    hero
      .from(".hero .logo__box", { clipPath: "inset(0% 0% 100% 0%)", duration: 1, ease: "power4.inOut", clearProps: "clipPath" })
      .from(".hero .logo__plaque", { scale: 0.7, autoAlpha: 0, duration: 0.55, ease: "back.out(1.7)" }, "-=0.35")
      .from(".hero .logo__plate", { yPercent: -130, autoAlpha: 0, duration: 0.4 }, "-=0.15")
      .from(".hero__slogan .w > span", { yPercent: 118, duration: 0.85, stagger: 0.1, ease: "power4.out" }, "-=0.1")
      .from(".hero__en", { autoAlpha: 0, letterSpacing: "0.9em", duration: 1 }, "<0.25")
      .from(".hero__lead, .hero__cta", { autoAlpha: 0, y: 22, duration: 0.7, stagger: 0.12 }, "-=0.6")
      .from(".hero .strip__item", { autoAlpha: 0, y: 26, duration: 0.7, stagger: 0.12 }, "-=0.45");

    /* حركة خفيفة للشعار مع النزول */
    gsap.to(".hero__logo", {
      y: -48, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
    });

    /* خطوط الجريدة ترتسم من اليمين */
    $$("[data-draw]").forEach((rule) => {
      gsap.from(rule, {
        scaleX: 0, transformOrigin: "right center", duration: 1.1, ease: "power3.inOut",
        scrollTrigger: { trigger: rule, start: "top 94%", once: true },
      });
    });

    /* عناوين الأقسام: الكلمات تطلع من تحت القناع */
    $$("[data-lines]").filter((el) => !el.closest(".hero")).forEach((el) => {
      gsap.from($$(".w > span", el), {
        yPercent: 118, duration: 0.9, stagger: 0.09, ease: "power4.out",
        scrollTrigger: { trigger: el, start: "top 90%", once: true },
      });
    });

    /* ظهور العناصر دفعة دفعة */
    const fades = $$("[data-fade]").filter((el) => !el.closest(".hero"));
    gsap.set(fades, { autoAlpha: 0, y: 30 });
    ScrollTrigger.batch(fades, {
      start: "top 92%", once: true,
      onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.12, overwrite: true, clearProps: "transform" }),
    });

    /* الخدمات: دخول فخم — البطاقات تنفتح من تحت، الأيقونات ترسم نفسها، الأرقام تنزل من قناع */
    const svcGrid = $("#svcStage");
    if (svcGrid) {
      const cards = $$(".svc__card", svcGrid);
      const q = (s) => $$(s, svcGrid);
      gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: { trigger: svcGrid, start: "top 78%", once: true },
      })
        .from(cards, { clipPath: "inset(100% 0% 0% 0%)", y: 64, duration: 1.1, ease: "power4.inOut", stagger: 0.14, clearProps: "clipPath,transform" }, 0)
        .from(q(".svc__no > span"), { yPercent: 115, duration: 0.8, stagger: 0.18, clearProps: "transform" }, 0.5)
        .fromTo(q(".svc__icon > *"), { strokeDasharray: 1, strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 1.3, ease: "power2.inOut", stagger: 0.05, clearProps: "strokeDasharray,strokeDashoffset" }, 0.55)
        .from(q(".svc__title"), { autoAlpha: 0, y: 30, duration: 0.8, stagger: 0.18, clearProps: "opacity,visibility,transform" }, 0.7)
        .from(q(".svc__desc"), { autoAlpha: 0, y: 20, duration: 0.8, stagger: 0.18, clearProps: "opacity,visibility,transform" }, 0.85)
        .from(q(".svc__list li"), { autoAlpha: 0, x: 28, duration: 0.6, stagger: 0.07, clearProps: "opacity,visibility,transform" }, 1.0);
    }

    /* شريط الشركاء: حركة هادئة تتوقف عند المرور */
    const pTrack = $("#partnersTrack");
    if (pTrack) {
      const pLoop = gsap.fromTo(pTrack, { xPercent: -50 }, { xPercent: 0, duration: 40, ease: "none", repeat: -1 });
      const pBox = $("#partnersMarquee");
      pBox.addEventListener("pointerenter", () => gsap.to(pLoop, { timeScale: 0, duration: 0.5 }));
      pBox.addEventListener("pointerleave", () => gsap.to(pLoop, { timeScale: 1, duration: 0.5 }));
    }

    /* الشريط المتحرك: يتسارع مع سرعة التمرير */
    const ticker = $("#ticker");
    const fillTicker = () => {
      const groups = $$(".ticker__group", ticker);
      const base = Array.from(groups[0].children).slice(0, 4);
      let guard = 0;
      while (groups[0].getBoundingClientRect().width < window.innerWidth * 1.05 && guard++ < 6) {
        base.forEach((n) => groups.forEach((g) => g.appendChild(n.cloneNode(true))));
      }
    };
    fillTicker();
    const loop = gsap.fromTo(ticker, { xPercent: -50 }, { xPercent: 0, duration: 42, ease: "none", repeat: -1 });
    let boost;
    ScrollTrigger.create({
      onUpdate: (self) => {
        const v = Math.abs(self.getVelocity());
        if (v < 80) return;
        if (boost) boost.kill();
        boost = gsap.timeline()
          .to(loop, { timeScale: 1 + Math.min(v / 450, 6), duration: 0.15, ease: "none", overwrite: true })
          .to(loop, { timeScale: 1, duration: 1.4, ease: "power2.out" });
      },
    });

    /* قبل / بعد: التمرير يمسح الصورة */
    const stage = $("#baStage");
    const before = $(".ba__before .ba__prod");
    const after = $("#baAfter .ba__prod");
    const ba = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: "#ba", start: () => `top ${navH()}px`, end: "+=110%",
        pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true,
      },
    });
    ba.to("#baAfter", { clipPath: "inset(0% 0% 0% 0%)", duration: 1 }, 0)
      .to("#baHandle", { x: () => stage.offsetWidth, duration: 1 }, 0)
      .to(before, { rotation: 16, xPercent: -18, yPercent: 4, duration: 1 }, 0)
      .from(after, { yPercent: 14, scale: 0.82, duration: 0.7 }, 0.15)
      .from("#baAfter .ba__prod", { boxShadow: "0px 0px 0 rgba(17,17,17,0)", duration: 0.7 }, 0.3);

    /* القيم: الأرقام الزرقاء تدخل أولاً */
    gsap.from(".vals .num", {
      scale: 0.4, autoAlpha: 0, transformOrigin: "right center", duration: 0.6, ease: "back.out(2)", stagger: 0.14,
      scrollTrigger: { trigger: ".vals", start: "top 80%", once: true },
    });

    /* نطاق الحملة الأزرق */
    gsap.from(".blue-band .btn", {
      autoAlpha: 0, x: -30, duration: 0.8,
      scrollTrigger: { trigger: ".blue-band", start: "top 70%", once: true },
    });

    /* فقاعات الواتساب */
    gsap.from(".chat .bubble, .chat .chat__quick a", {
      autoAlpha: 0, y: 16, duration: 0.5, stagger: 0.18, delay: 0.3, clearProps: "transform",
      scrollTrigger: { trigger: ".phone", start: "top 78%", once: true },
    });
  });

  mm.add("(prefers-reduced-motion: reduce)", () => {
    /* بدون حركة: نعرض الفرق بين قبل وبعد ثابتًا في المنتصف */
    gsap.set("#baAfter", { clipPath: "inset(0% 50% 0% 0%)" });
    gsap.set("#baHandle", { x: () => $("#baStage").offsetWidth / 2 });
  });

  /* ---------- الخدمات: سحب بالماوس/اللمس + قصور ذاتي + تحرك تلقائي هادئ ---------- */
  if (svcStage && svcTrack) {
    const cards = $$(".svc__card", svcTrack);
    const S = { pos: 0, vel: 0, drift: 0, driftTo: 0 };
    let setW = 0, dragging = false, hovering = false, visible = true, lastX = 0, lastT = 0, startX = 0, moved = false, resumeId;
    const wrap = (v) => ((v % setW) + setW) % setW;
    const measure = () => {
      const orig = $$(".svc__card:not(.is-clone)", svcTrack);
      setW = orig.reduce((s, c) => s + c.getBoundingClientRect().width, 0);
      svcTrack.style.marginInlineStart = -setW + "px";
      render();
    };
    const render = () => { if (setW) gsap.set(svcTrack, { x: wrap(S.pos) }); };
    const DRIFT = 0.035; /* بكسل لكل ميلي ثانية */
    const wantDrift = () => !reduceMotion && !dragging && !hovering && visible;
    const resumeSoon = () => { clearTimeout(resumeId); resumeId = setTimeout(() => (S.driftTo = wantDrift() ? DRIFT : 0), 1400); };
    const settle = () => { S.driftTo = wantDrift() ? S.driftTo : 0; };

    gsap.ticker.add((_, dt) => {
      if (!setW) return;
      S.drift += (S.driftTo - S.drift) * Math.min(1, dt / 400);
      if (!dragging) {
        S.pos += S.vel * dt + S.drift * dt;
        S.vel *= Math.pow(0.94, dt / 16.7);
        if (Math.abs(S.vel) < 0.002) S.vel = 0;
        render();
      }
    });

    const down = (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragging = true; moved = false; S.vel = 0;
      gsap.killTweensOf(S);
      startX = lastX = e.clientX; lastT = performance.now();
      svcStage.classList.add("is-dragging");
      S.driftTo = 0; clearTimeout(resumeId);
      try { svcStage.setPointerCapture(e.pointerId); } catch (_) { /* لا يهم */ }
    };
    const move = (e) => {
      if (!dragging) return;
      const now = performance.now();
      const dx = e.clientX - lastX, dt = Math.max(1, now - lastT);
      if (Math.abs(e.clientX - startX) > 4) moved = true;
      S.pos += dx; S.vel = 0.8 * S.vel + 0.2 * (dx / dt);
      lastX = e.clientX; lastT = now;
      render();
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      svcStage.classList.remove("is-dragging");
      if (performance.now() - lastT > 80) S.vel = 0;
      resumeSoon();
    };
    svcStage.addEventListener("pointerdown", down);
    svcStage.addEventListener("pointermove", move);
    svcStage.addEventListener("pointerup", up);
    svcStage.addEventListener("pointercancel", up);
    svcStage.addEventListener("dragstart", (e) => e.preventDefault());

    /* الأسهم + لوحة المفاتيح */
    const go = (dir) => {
      const step = svcTrack.firstElementChild.getBoundingClientRect().width;
      S.vel = 0; clearTimeout(resumeId); S.driftTo = 0;
      gsap.killTweensOf(S);
      gsap.to(S, { pos: S.pos + dir * step, duration: reduceMotion ? 0 : 0.9, ease: "power3.inOut", onUpdate: render, onComplete: resumeSoon });
    };
    $("#svcNext")?.addEventListener("click", () => go(-1));
    $("#svcPrev")?.addEventListener("click", () => go(1));
    svcStage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    });

    /* تمرير الماوس: توقف التحرك التلقائي + البطاقة تتحول لأسود */
    cards.forEach((c) => {
      c.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse" || dragging) return;
        hovering = true; S.driftTo = 0; c.classList.add("is-on");
      });
      c.addEventListener("pointerleave", () => { c.classList.remove("is-on"); });
      if (!reduceMotion) {
        const icon = $(".svc__icon", c);
        const ix = gsap.quickTo(icon, "x", { duration: 0.6, ease: "power3" });
        const iy = gsap.quickTo(icon, "y", { duration: 0.6, ease: "power3" });
        c.addEventListener("pointermove", (e) => {
          if (e.pointerType !== "mouse" || dragging) return;
          const r = c.getBoundingClientRect();
          ix(((e.clientX - r.left) / r.width - 0.5) * -24);
          iy(((e.clientY - r.top) / r.height - 0.5) * 18);
        });
        c.addEventListener("pointerleave", () => { ix(0); iy(0); });
      }
    });
    svcStage.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hovering = false; resumeSoon(); } });

    ScrollTrigger.create({ trigger: svcStage, start: "top bottom", end: "bottom top", onToggle: (st) => { visible = st.isActive; if (!visible) S.driftTo = 0; else resumeSoon(); } });
    measure();
    window.addEventListener("resize", measure);
    ScrollTrigger.addEventListener("refresh", measure);
    window.addEventListener("load", () => { measure(); resumeSoon(); });
    resumeSoon();
  }

  /* ---------- محادثة الواتساب التفاعلية ---------- */
  const chat = $("#chat");
  const quick = $(".chat__quick", chat);
  const arabicDigit = (n) => String.fromCharCode(0x0660 + n);

  $$("[data-pick]", chat).forEach((btn, i) => {
    btn.addEventListener("click", () => {
      $$(".bubble--dyn", chat).forEach((n) => n.remove());

      const me = document.createElement("div");
      me.className = "bubble bubble--me bubble--dyn";
      me.textContent = arabicDigit(i + 1);
      const reply = document.createElement("div");
      reply.className = "bubble bubble--dyn";
      reply.textContent = btn.dataset.reply;
      chat.insertBefore(me, quick);
      chat.insertBefore(reply, quick);

      if (!reduceMotion) gsap.from([me, reply], { autoAlpha: 0, y: 14, duration: 0.45, stagger: 0.35, clearProps: "transform" });

      const radio = $(`input[name="service"][value="${btn.dataset.pick}"]`);
      if (radio) radio.checked = true;
    });
  });

  /* ---------- النموذج ← واتساب ---------- */
  const form = $("#form");
  const status = $("#formStatus");
  const getWaNumber = () => (document.querySelector('meta[name="whatsapp-number"]')?.content || "").replace(/\D/g, "");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    if (!name) {
      status.textContent = "اكتب اسمك أو اسم مشروعك أول.";
      $("#f-name").focus();
      return;
    }
    const waNumber = getWaNumber();
    if (!waNumber) {
      status.textContent = "قناة الواتساب ما انربطت بعد. رجاءً جرّب بعد شوي.";
      return;
    }
    const msg = String(data.get("msg") || "").trim();
    const text = [
      "هلا نوفمبر،",
      `الاسم: ${name}`,
      `أحتاج: ${data.get("service")}`,
      msg && `التفاصيل: ${msg}`,
    ].filter(Boolean).join("\n");
    const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
    const win = window.open(url, "_blank", "noopener");
    status.textContent = "";
    if (!win) {
      /* بعض المتصفحات والإطارات تمنع فتح النوافذ: نعرض رابطًا عاديًا */
      const a = document.createElement("a");
      a.href = url; a.target = "_blank"; a.rel = "noopener"; a.textContent = "اضغط هنا لفتح واتساب";
      a.style.textDecoration = "underline";
      status.appendChild(a);
    } else {
      status.textContent = "جاري فتح واتساب…";
    }
  });

  /* ---------- تحديث المواضع بعد تحميل الخطوط والصور ---------- */
  const refresh = () => ScrollTrigger.refresh();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  window.addEventListener("load", refresh);
  };

  const editing = new URLSearchParams(location.search).has("edit");
  const reveal = () => document.documentElement.classList.remove("pending");
  loadContent()
    .then((c) => applyContent(c, editing))
    .catch((e) => console.error(e))
    .then(() => {
      reveal();
      if (editing) { document.documentElement.classList.add("editing"); return; }
      boot();
    });
})();
