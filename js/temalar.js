/* ==========================================================================
   Katre Butik Pastane · QR menü · temalar.js (Aşama 4)
   Özel gün temaları: tarihle kendiliğinden açılma, önizleme ile geçiş,
   süslemeler ve temiz kapanma.
   - Tema seçimi tek yerde: Katre.temaUygula(ad). Bu dosya yalnız
     "katre:tema" olayını dinleyip süslemeyi kurar/söker.
   - Önizleme seçimi varsa (Katre.onizleme() !== null) tarih kuralı
     uygulanmaz.
   - Tarih teması, betik çalışır çalışmaz uygulanır; böylece imza.js
     katre:hazir anında doğru temayla (altın damla / kalp) başlar.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var K = window.Katre;
  if (!K || typeof K.temaUygula !== "function") return;

  var veri = K.veri || {};
  var T = veri.temalar || {};
  var SIRA = ["yilbasi", "sevgililer", "anneler"];
  var NS = "http://www.w3.org/2000/svg";
  var etkin = null; // { ad, ogeler: [], temizlik: [] }

  /* ------------------------------------------------------------------------
     Yardımcılar
     ------------------------------------------------------------------------ */
  function el(etiket, sinif, metin) {
    var e = document.createElement(etiket);
    if (sinif) e.className = sinif;
    if (metin !== undefined && metin !== null) e.textContent = metin;
    return e;
  }

  function kaldir(e) {
    if (e && e.parentNode) e.parentNode.removeChild(e);
  }

  function azaltilmis() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function animVar() {
    return typeof Element !== "undefined" && typeof Element.prototype.animate === "function";
  }

  function rastgele(a, b) {
    return a + Math.random() * (b - a);
  }

  function damlaSuruyor() {
    return root.classList.contains("damla-bekliyor");
  }

  // Süsü yumuşakça söker
  function yumusakKaldir(e) {
    if (!e || !e.parentNode) return;
    if (!animVar() || azaltilmis()) { kaldir(e); return; }
    try {
      var a = e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease-out", fill: "forwards" });
      a.onfinish = function () { kaldir(e); };
    } catch (x) {
      kaldir(e);
    }
  }

  /* ------------------------------------------------------------------------
     Tarih kuralları (İstanbul saati)
     ------------------------------------------------------------------------ */
  function istanbulTarih() {
    var t = new Date(Date.now() + 3 * 3600 * 1000);
    return { yil: t.getUTCFullYear(), ay: t.getUTCMonth() + 1, gun: t.getUTCDate() };
  }

  function mdCoz(s) {
    var m = /^(\d{1,2})-(\d{1,2})$/.exec(String(s || ""));
    return m ? Number(m[1]) * 100 + Number(m[2]) : null;
  }

  // Yıl dönen aralık da desteklenir (12-15 → 01-01)
  function aralikta(b, bas, bit) {
    if (bas === null || bit === null) return false;
    return bas <= bit ? (b >= bas && b <= bit) : (b >= bas || b <= bit);
  }

  function mayisIkinciPazar(yil) {
    var g = new Date(Date.UTC(yil, 4, 1)).getUTCDay(); // 0 = Pazar
    return 1 + (7 - g) % 7 + 7;
  }

  function temaAktifMi(t, d) {
    if (!t) return false;
    if (t.kural === "mayis-2-pazar") {
      var g = mayisIkinciPazar(d.yil);
      var once = Math.max(0, Number(t.gun_once) || 0);
      return d.ay === 5 && d.gun >= g - once && d.gun <= g;
    }
    return aralikta(d.ay * 100 + d.gun, mdCoz(t.bas), mdCoz(t.bit));
  }

  function tarihTemasi() {
    var d = istanbulTarih();
    for (var i = 0; i < SIRA.length; i++) {
      if (temaAktifMi(T[SIRA[i]], d)) return SIRA[i];
    }
    return "yok";
  }

  function otoKontrol() {
    var oz = typeof K.onizleme === "function" ? K.onizleme() : null;
    if (oz) return; // önizleme seçimi önceliklidir
    var ad = tarihTemasi();
    if (ad !== root.getAttribute("data-tema")) K.temaUygula(ad);
  }

  /* ------------------------------------------------------------------------
     Ortak süsler
     ------------------------------------------------------------------------ */
  function mesajEkle(e, metin, harfHarf) {
    var logo = document.getElementById("acilis-logo");
    if (!metin || !logo || !logo.parentNode) return;
    var gecikme = damlaSuruyor() ? 1350 : 250;
    var p = el("p", "tema-mesaj");
    p.style.setProperty("--tema-gecikme", gecikme + "ms");

    if (harfHarf && !azaltilmis()) {
      p.className += " tema-mesaj--yazi";
      p.appendChild(el("span", "gorunmez", metin));
      var kelimeler = metin.split(" ");
      var adim = Math.min(60, 1200 / Math.max(1, metin.length)); // toplam ~1,2 sn
      var sira = 0;
      kelimeler.forEach(function (k, ki) {
        var ks = el("span", "tema-kelime");
        ks.setAttribute("aria-hidden", "true");
        for (var j = 0; j < k.length; j++) {
          var h = el("span", "tema-harf", k.charAt(j));
          h.style.animationDelay = Math.round(gecikme + sira * adim) + "ms";
          ks.appendChild(h);
          sira++;
        }
        p.appendChild(ks);
        if (ki < kelimeler.length - 1) {
          p.appendChild(document.createTextNode(" "));
          sira++;
        }
      });
    } else {
      p.textContent = metin;
    }

    logo.parentNode.insertBefore(p, logo.nextSibling);
    e.ogeler.push(p);
  }

  function cagriEkle(e, metin) {
    var vitrin = document.getElementById("vitrin");
    if (!metin || !vitrin || !vitrin.parentNode) return;
    var k = veri.kimlik || {};
    var n = String(k.whatsapp || "").replace(/\D/g, "");
    var href = n
      ? "https://wa.me/" + n + "?text=" + encodeURIComponent("Merhaba, özel bir pasta yaptırmak istiyorum.")
      : (k.instagram_url || "");
    if (!href) return;

    var kap = el("div", "tema-cagri");
    var a = el("a", "tema-cagri-baglanti");
    a.href = href;
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener noreferrer");
    a.appendChild(el("span", null, metin));

    var s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    s.setAttribute("class", "tema-cagri-ok");
    var p = document.createElementNS(NS, "path");
    p.setAttribute("d", "M5 12h14M13 6l6 6-6 6");
    s.appendChild(p);
    a.appendChild(s);

    kap.appendChild(a);
    vitrin.parentNode.insertBefore(kap, vitrin);
    e.ogeler.push(kap);
  }

  function notEkle(e, metin) {
    var ziyaret = document.getElementById("ziyaret");
    var bas = ziyaret && ziyaret.querySelector(".bolum-bas");
    if (!metin || !bas || !bas.parentNode) return;
    var p = el("p", "tema-not", metin);
    bas.parentNode.insertBefore(p, bas.nextSibling);
    e.ogeler.push(p);
  }

  /* ------------------------------------------------------------------------
     Yılbaşı: kemer ve kar
     ------------------------------------------------------------------------ */
  function kemerEkle(e) {
    var logo = document.getElementById("acilis-logo");
    if (!logo) return;
    var k = el("span", "tema-kemer");
    k.setAttribute("aria-hidden", "true");
    k.style.setProperty("--tema-gecikme", (damlaSuruyor() ? 900 : 200) + "ms");
    k.innerHTML =
      '<svg viewBox="0 0 100 140" preserveAspectRatio="none" focusable="false">' +
        '<path d="M4 139V50A46 46 0 0 1 96 50V139" fill="none" stroke="#E2C27E" stroke-width="1" vector-effect="non-scaling-stroke"/>' +
        '<path d="M9 139V52A41 41 0 0 1 91 52V139" fill="none" stroke="#E2C27E" stroke-opacity=".45" stroke-width="1" vector-effect="non-scaling-stroke"/>' +
      "</svg>";
    logo.appendChild(k);
    e.ogeler.push(k);
  }

  function karKur(e) {
    if (azaltilmis()) return;
    var acilis = document.getElementById("acilis");
    if (!acilis) return;
    var cv = document.createElement("canvas");
    var ctx = cv.getContext ? cv.getContext("2d") : null;
    if (!ctx) return;

    cv.className = "tema-kar";
    cv.setAttribute("aria-hidden", "true");
    var perde = acilis.querySelector(".acilis-perde");
    acilis.insertBefore(cv, perde ? perde.nextSibling : acilis.firstChild);
    e.ogeler.push(cv);

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var BOY = [1.3, 2.1, 3.2], HIZ = [14, 24, 38], ALFA = [0.55, 0.75, 0.95];
    var W = 0, H = 0, taneler = [], rafId = 0, son = 0;
    var gorunur = true, calisiyor = false, io = null, rt = 0;

    // Her boy için bir kez çizilen yumuşak tane
    var sprite = BOY.map(function (r) {
      var s = Math.ceil(r * 2 + 4);
      var c = document.createElement("canvas");
      c.width = c.height = Math.ceil(s * dpr);
      var x = c.getContext("2d");
      x.scale(dpr, dpr);
      var g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, r + 1.5);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.55, "rgba(255,255,255,.85)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.beginPath();
      x.arc(s / 2, s / 2, r + 1.5, 0, Math.PI * 2);
      x.fill();
      return { c: c, s: s };
    });

    function boyutla() {
      W = acilis.clientWidth;
      H = acilis.clientHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function yeniTane(ustten) {
      var k = Math.random() < 0.5 ? 0 : (Math.random() < 0.65 ? 1 : 2);
      return {
        k: k,
        x0: Math.random() * W,
        y: ustten ? -10 - Math.random() * 40 : Math.random() * H,
        faz: Math.random() * 6.283,
        frek: 0.4 + Math.random() * 0.6,
        gen: 6 + Math.random() * 14,
        hiz: HIZ[k] * (0.8 + Math.random() * 0.4)
      };
    }

    boyutla();
    var adet = W < 420 ? 34 : 45;
    for (var i = 0; i < adet; i++) taneler.push(yeniTane(false));

    function ciz(t) {
      rafId = 0;
      if (!calisiyor) return;
      var dt = son ? Math.min(0.05, (t - son) / 1000) : 0.016;
      son = t;
      ctx.clearRect(0, 0, W, H);
      for (var j = 0; j < taneler.length; j++) {
        var tn = taneler[j];
        tn.y += tn.hiz * dt;
        tn.faz += tn.frek * dt;
        if (tn.y > H + 8) {
          taneler[j] = tn = yeniTane(true);
        }
        var sp = sprite[tn.k];
        ctx.globalAlpha = ALFA[tn.k];
        ctx.drawImage(sp.c, tn.x0 + Math.sin(tn.faz) * tn.gen - sp.s / 2, tn.y - sp.s / 2, sp.s, sp.s);
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(ciz);
    }

    // Açılış ekranda değilken ya da sekme gizliyken durur
    function durum() {
      var olmali = gorunur && !document.hidden;
      if (olmali && !calisiyor) {
        calisiyor = true;
        son = 0;
        rafId = requestAnimationFrame(ciz);
      } else if (!olmali && calisiyor) {
        calisiyor = false;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (l) {
        gorunur = l[l.length - 1].isIntersecting;
        durum();
      }, { threshold: 0 });
      io.observe(acilis);
    }

    function boyutDegisti() {
      clearTimeout(rt);
      rt = setTimeout(boyutla, 150);
    }
    window.addEventListener("resize", boyutDegisti);
    document.addEventListener("visibilitychange", durum);
    durum();

    e.temizlik.push(function () {
      calisiyor = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      clearTimeout(rt);
      if (io) io.disconnect();
      window.removeEventListener("resize", boyutDegisti);
      document.removeEventListener("visibilitychange", durum);
    });
  }

  /* ------------------------------------------------------------------------
     Anneler Günü: gül yaprakları (en çok 10, sonra durur)
     ------------------------------------------------------------------------ */
  function yaprakKur(e) {
    if (azaltilmis() || !animVar()) return;
    var acilis = document.getElementById("acilis");
    if (!acilis) return;

    var kat = el("div", "tema-yaprak-kat");
    kat.setAttribute("aria-hidden", "true");
    var perde = acilis.querySelector(".acilis-perde");
    acilis.insertBefore(kat, perde ? perde.nextSibling : acilis.firstChild);
    e.ogeler.push(kat);

    var animler = [], io = null, karar = false, bekle = 0;
    var GORSEL = "img/tema/gul-yaprak.webp";

    function baslat(gorselVar) {
      if (karar || etkin !== e) return;
      karar = true;
      clearTimeout(bekle);
      // Gerçek yaprak görseli yoksa yaprak yok (çizim gibi oval istemiyoruz)
      if (!gorselVar) return;
      var H = acilis.clientHeight || 700;
      var dus = H + 80;

      for (var i = 0; i < 10; i++) {
        var p;
        if (gorselVar) {
          p = el("img", "tema-yaprak");
          p.alt = "";
          p.setAttribute("decoding", "async");
          p.src = GORSEL;
        } else {
          p = el("span", "tema-yaprak tema-yaprak--oval");
        }
        var boy = rastgele(14, 26);
        p.style.width = boy + "px";
        p.style.height = Math.round(boy * 1.3) + "px";
        p.style.left = rastgele(5, 92) + "%";
        kat.appendChild(p);

        var yon = Math.random() < 0.5 ? -1 : 1;
        var sal = rastgele(18, 44) * yon;
        var don = rastgele(40, 100) * yon;
        var a = p.animate([
          { transform: "translate(0px, 0px) rotate(0deg)", opacity: 0, offset: 0 },
          { transform: "translate(" + sal + "px, " + (dus * 0.25) + "px) rotate(" + (don * 0.3) + "deg)", opacity: 0.9, offset: 0.2 },
          { transform: "translate(" + (-sal * 0.6) + "px, " + (dus * 0.55) + "px) rotate(" + (don * 0.6) + "deg)", opacity: 0.85, offset: 0.55 },
          { transform: "translate(" + (sal * 0.4) + "px, " + (dus * 0.85) + "px) rotate(" + (don * 0.9) + "deg)", opacity: 0.6, offset: 0.85 },
          { transform: "translate(0px, " + dus + "px) rotate(" + don + "deg)", opacity: 0, offset: 1 }
        ], {
          duration: rastgele(8000, 12000),
          delay: 400 + i * 700 + rastgele(0, 400),
          easing: "cubic-bezier(.3,.2,.5,1)",
          fill: "both"
        });
        a.onfinish = (function (el2) {
          return function () { kaldir(el2); };
        })(p);
        animler.push(a);
      }

      // Açılış ekranda değilken yapraklar bekler
      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(function (l) {
          var g = l[l.length - 1].isIntersecting && !document.hidden;
          animler.forEach(function (an) {
            try {
              if (g && an.playState === "paused") an.play();
              else if (!g && an.playState === "running") an.pause();
            } catch (x) {}
          });
        }, { threshold: 0 });
        io.observe(acilis);
      }
    }

    // Görsel varsa o, yoksa yumuşak pembe oval
    var test = new Image();
    var yaprakVar = !!(window.KATRE && KATRE.temalar && KATRE.temalar.anneler && KATRE.temalar.anneler.yaprak);
    if (!yaprakVar) return;
    test.onload = function () { baslat(true); };
    test.onerror = function () { baslat(false); };
    test.src = GORSEL;
    bekle = setTimeout(function () { baslat(false); }, 1500);

    e.temizlik.push(function () {
      karar = true;
      clearTimeout(bekle);
      test.onload = test.onerror = null;
      if (io) io.disconnect();
      animler.forEach(function (an) { try { an.cancel(); } catch (x) {} });
      animler = [];
    });
  }

  /* ------------------------------------------------------------------------
     Fanus içi süs (imza.js'in "katre:fanus" olayı)
     ------------------------------------------------------------------------ */
  function fanusKar(kap, toplam) {
    for (var i = 0; i < 8; i++) {
      var s = el("span", "tema-tane" + (i % 3 === 0 ? " tema-tane--kucuk" : ""));
      s.style.left = rastgele(32, 68) + "%";
      s.style.top = rastgele(24, 66) + "%";
      kap.appendChild(s);
      var dx = rastgele(-10, 10), dy = rastgele(8, 18);
      s.animate([
        { transform: "translate(0px, -6px)", opacity: 0, offset: 0 },
        { transform: "translate(" + (dx * 0.3) + "px, " + (dy * 0.1) + "px)", opacity: 1, offset: 0.2 },
        { transform: "translate(" + dx + "px, " + dy + "px)", opacity: 0.85, offset: 1 }
      ], { duration: toplam, delay: rastgele(0, 160), easing: "ease-in-out", fill: "both" });
    }
  }

  function fanusParilti(kap, toplam) {
    for (var i = 0; i < 6; i++) {
      var s = el("span", "tema-parilti");
      s.style.left = rastgele(28, 72) + "%";
      s.style.top = rastgele(34, 78) + "%";
      kap.appendChild(s);
      s.animate([
        { transform: "scale(.2) rotate(0deg)", opacity: 0, offset: 0 },
        { transform: "scale(1) rotate(20deg)", opacity: 1, offset: 0.45 },
        { transform: "scale(.3) rotate(40deg)", opacity: 0, offset: 1 }
      ], {
        duration: rastgele(550, 800),
        delay: rastgele(0, Math.max(0, toplam - 650)),
        easing: "ease-in-out",
        fill: "both"
      });
    }
  }

  document.addEventListener("katre:fanus", function (ev) {
    if (!etkin || azaltilmis() || !animVar()) return;
    var d = (ev && ev.detail) || {};
    if (!d.kap) return;
    var toplam = (Number(d.bekleme) || 0) + (Number(d.sure) || 450) + 180;
    try {
      if (etkin.ad === "yilbasi") fanusKar(d.kap, toplam);
      else if (etkin.ad === "sevgililer") fanusParilti(d.kap, toplam);
    } catch (x) {}
  });

  /* ------------------------------------------------------------------------
     Temalar: kur / kapat
     ------------------------------------------------------------------------ */
  var SUSLEME = {
    yilbasi: function (e) {
      var t = T.yilbasi || {};
      kemerEkle(e);
      mesajEkle(e, t.mesaj, false);
      karKur(e);
      notEkle(e, t.mesaj);
    },
    sevgililer: function (e) {
      var t = T.sevgililer || {};
      mesajEkle(e, t.mesaj, true);
      cagriEkle(e, t.cagri);
      notEkle(e, t.mesaj);
    },
    anneler: function (e) {
      var t = T.anneler || {};
      mesajEkle(e, t.mesaj, true);
      cagriEkle(e, t.cagri);
      yaprakKur(e);
      notEkle(e, t.mesaj);
    }
  };

  // Her şeyi temizler: canvas, dinleyiciler, animasyonlar, eklenen öğeler
  function kapat() {
    if (!etkin) return;
    var e = etkin;
    etkin = null;
    e.temizlik.forEach(function (fn) { try { fn(); } catch (x) {} });
    e.ogeler.forEach(yumusakKaldir);
    e.temizlik = [];
    e.ogeler = [];
  }

  function kur(ad) {
    if (etkin && etkin.ad === ad) return;
    kapat();
    if (!ad || ad === "yok" || !SUSLEME[ad]) return;
    etkin = { ad: ad, ogeler: [], temizlik: [] };
    try {
      SUSLEME[ad](etkin);
    } catch (x) {
      if (window.console && console.warn) console.warn("[Katre] tema süslemesi kurulamadı:", x);
    }
  }

  /* ------------------------------------------------------------------------
     Başlatma
     ------------------------------------------------------------------------ */
  document.addEventListener("katre:tema", function (ev) {
    var ad = (ev && ev.detail && ev.detail.tema) || root.getAttribute("data-tema") || "yok";
    kur(ad);
  });

  try { otoKontrol(); } catch (x) {}
  kur(root.getAttribute("data-tema") || "yok");

  // Dakikada bir tarih kontrolü; sekme geri gelince hemen
  setInterval(function () {
    try { otoKontrol(); } catch (x) {}
  }, 60000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      try { otoKontrol(); } catch (x) {}
    }
  });
})();
