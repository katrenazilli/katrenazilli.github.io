/* ==========================================================================
   Katre Butik Pastane · QR menü · imza.js (Aşama 3)
   İmza hareketler: damla açılışı, fanus, küçük dokunuşlar.
   CSS eki gerekmez: öğeler satır içi stil + Web Animations API ile
   (yalnız transform ve opacity) çalışır. API yoksa ya da azaltılmış
   hareket açıksa sessizce atlanır; sayfa her durumda çalışır.
   Dinlediği olaylar: katre:hazir, katre:panel-acildi, katre:panel-kapandi
   Yaydığı olay: katre:fanus {kap, bekleme, sure, tema}  (temalar.js süsler)
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var EGRI = "cubic-bezier(.2,.7,.2,1)";
  var sayac = 0;

  /* ------------------------------------------------------------------------
     Yardımcılar
     ------------------------------------------------------------------------ */
  function azaltilmis() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function animVar() {
    return typeof Element !== "undefined" && typeof Element.prototype.animate === "function";
  }

  function yakin(e, sec) {
    while (e && e.nodeType === 1) {
      var m = e.matches || e.webkitMatchesSelector || e.msMatchesSelector;
      if (m && m.call(e, sec)) return e;
      e = e.parentNode;
    }
    return null;
  }

  function kaldir(e) {
    if (e && e.parentNode) e.parentNode.removeChild(e);
  }

  function iptal(a) {
    try { if (a) a.cancel(); } catch (x) {}
  }

  function tema() {
    return root.getAttribute("data-tema") || "yok";
  }

  function olay(ad, detay) {
    var K = window.Katre;
    if (K && typeof K.olay === "function") { K.olay(ad, detay); return; }
    try { document.dispatchEvent(new CustomEvent(ad, { detail: detay })); } catch (x) {}
  }

  function damlaKaydet() {
    try { window.sessionStorage.setItem("katre:damla", "1"); } catch (x) {}
  }

  /* ------------------------------------------------------------------------
     1. DAMLA AÇILIŞI
     ------------------------------------------------------------------------ */
  function renkler(t) {
    if (t === "yilbasi" || t === "sevgililer") {
      return { a: "#FFF1C8", b: "#D8B46A", c: "#8E6A2A", halka: "rgba(232, 207, 149, .9)" };
    }
    if (t === "anneler") {
      return { a: "#F7E3D2", b: "#C99A7A", c: "#7E4A3A", halka: "rgba(240, 205, 185, .9)" };
    }
    return { a: "#EFCF98", b: "#B9785A", c: "#6E3420", halka: "rgba(233, 196, 150, .9)" };
  }

  // Işık yansımalı, gölgeli bakır-altın damla
  function damlaSvg(n, r) {
    var g = "kd-g" + n;
    return '<svg viewBox="0 0 40 56" width="40" height="56" style="position:absolute;left:0;top:0;display:block" focusable="false">' +
      '<defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="' + r.a + '"/>' +
        '<stop offset=".55" stop-color="' + r.b + '"/>' +
        '<stop offset="1" stop-color="' + r.c + '"/>' +
      '</linearGradient></defs>' +
      '<path d="M20 2C20 2 5 22 5 36a15 15 0 0 0 30 0C35 22 20 2 20 2z" fill="url(#' + g + ')" stroke="rgba(50,25,15,.28)" stroke-width=".8"/>' +
      '<path d="M30.5 37.5a11 11 0 0 1-9.5 11" fill="none" stroke="rgba(40,18,8,.28)" stroke-width="2.2" stroke-linecap="round"/>' +
      '<ellipse cx="13.6" cy="31.5" rx="3" ry="6.6" transform="rotate(20 13.6 31.5)" fill="#fff" fill-opacity=".6"/>' +
      '<circle cx="24.5" cy="43" r="1.5" fill="#fff" fill-opacity=".4"/>' +
    '</svg>';
  }

  // Sevgililer: damlanın dönüştüğü tek altın kalp
  function kalpSvg(n) {
    var g = "kk-g" + n;
    return '<svg viewBox="0 0 40 56" width="40" height="56" style="position:absolute;left:0;top:0;display:block;opacity:0" focusable="false">' +
      '<defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#FFF1C8"/>' +
        '<stop offset=".55" stop-color="#D8B46A"/>' +
        '<stop offset="1" stop-color="#8E6A2A"/>' +
      '</linearGradient></defs>' +
      '<path d="M20 50C8 41 4 34 4 27.5A8.5 8.5 0 0 1 20 22a8.5 8.5 0 0 1 16 5.5C36 34 32 41 20 50z" fill="url(#' + g + ')" stroke="rgba(60,30,10,.28)" stroke-width=".8"/>' +
      '<ellipse cx="11" cy="28" rx="2.4" ry="4.2" transform="rotate(-30 11 28)" fill="#fff" fill-opacity=".55"/>' +
    '</svg>';
  }

  function damlaOynat(acilis, logo) {
    var t = tema(), r = renkler(t), n = ++sayac;
    var lr = logo.getBoundingClientRect();
    var ar = acilis.getBoundingClientRect();
    var cx = lr.left - ar.left + lr.width / 2;
    var cy = lr.top - ar.top + lr.height / 2;

    // Katman logonun içinde değil: logonun opaklık animasyonu onu gizlemesin
    var kat = document.createElement("div");
    kat.setAttribute("aria-hidden", "true");
    kat.style.cssText = "position:absolute;left:" + cx + "px;top:" + cy + "px;width:0;height:0;z-index:3;pointer-events:none;";

    var dis = document.createElement("div");
    dis.style.cssText = "position:absolute;left:-20px;top:-51px;width:40px;height:56px;";
    var ic = document.createElement("div");
    ic.style.cssText = "position:relative;width:40px;height:56px;transform-origin:50% 91%;filter:drop-shadow(0 6px 6px rgba(0,0,0,.3));";
    ic.innerHTML = damlaSvg(n, r) + (t === "sevgililer" ? kalpSvg(n) : "");
    dis.appendChild(ic);
    kat.appendChild(dis);

    var halkalar = [];
    for (var i = 0; i < 2; i++) {
      var h = document.createElement("div");
      h.style.cssText = "position:absolute;left:-32px;top:-32px;width:64px;height:64px;border:1px solid " + r.halka + ";border-radius:50%;opacity:0;";
      kat.appendChild(h);
      halkalar.push(h);
    }
    acilis.appendChild(kat);

    var mesafe = Math.max(150, Math.min(300, cy - 10));
    var anims = [];

    // Yerçekimi hissi: hızlanarak düşüş (~700 ms)
    anims.push(dis.animate(
      [{ transform: "translateY(" + (-mesafe) + "px)" }, { transform: "translateY(0px)" }],
      { duration: 700, easing: "cubic-bezier(.5,0,.85,.55)", fill: "both" }
    ));
    // Belirme, değme anında yassılıp kaybolma
    anims.push(ic.animate([
      { opacity: 0, transform: "scale(.9, .9)", offset: 0 },
      { opacity: 1, transform: "scale(1, 1)", offset: 0.2 },
      { opacity: 1, transform: "scale(1, 1)", offset: 0.78 },
      { opacity: 0, transform: "scale(1.3, .45)", offset: 1 }
    ], { duration: 900, easing: "linear", fill: "both" }));

    if (t === "sevgililer" && ic.children.length > 1) {
      anims.push(ic.children[0].animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: 240, delay: 320, easing: "ease-in-out", fill: "both" }
      ));
      anims.push(ic.children[1].animate(
        [{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "scale(1)" }],
        { duration: 260, delay: 320, easing: EGRI, fill: "both" }
      ));
    }

    // İki ince halka (~600 ms)
    halkalar.forEach(function (hl, j) {
      anims.push(hl.animate(
        [{ opacity: 0.95, transform: "scale(.3)" }, { opacity: 0, transform: "scale(3.4)" }],
        { duration: 600, delay: 700 + j * 130, easing: "cubic-bezier(.2,.6,.3,1)", fill: "forwards" }
      ));
    });

    // Logo halkalarla birlikte belirir
    anims.push(logo.animate(
      [{ opacity: 0, transform: "scale(.97)" }, { opacity: 1, transform: "scale(1)" }],
      { duration: 600, delay: 700, easing: EGRI, fill: "backwards" }
    ));
    root.classList.remove("damla-bekliyor");

    var bitti = false;
    var zaman = setTimeout(bitir, 1550);

    // Dokunulursa anında biter
    function bitir() {
      if (bitti) return;
      bitti = true;
      clearTimeout(zaman);
      document.removeEventListener("pointerdown", bitir, true);
      document.removeEventListener("keydown", bitir, true);
      anims.forEach(iptal);
      kaldir(kat);
      girisBitir(380);
    }
    document.addEventListener("pointerdown", bitir, true);
    document.addEventListener("keydown", bitir, true);
  }

  var damlaIstendi = false;

  // Açılış önce tek başına oynar; bitince sayfa aşağıdan yumuşakça gelir
  function girisBitir(bekle) {
    setTimeout(function () {
      if (!root.classList.contains("giris")) return;
      root.classList.remove("giris");
      root.classList.add("giris-gecis");
      setTimeout(function () { root.classList.remove("giris-gecis"); }, 1000);
      try { document.dispatchEvent(new CustomEvent("katre:giris-bitti")); } catch (x) {}
    }, bekle || 0);
  }

  function damlaBasla() {
    if (damlaIstendi) return;
    damlaIstendi = true;
    if (!root.classList.contains("damla-bekliyor")) return;
    damlaKaydet();

    var acilis = document.getElementById("acilis");
    var logo = document.getElementById("acilis-logo");
    var asagida = (window.pageYOffset || 0) > (acilis ? acilis.offsetHeight / 2 : 0);
    if (!acilis || !logo || azaltilmis() || !animVar() || asagida) {
      root.classList.remove("damla-bekliyor");
      girisBitir(0);
      return;
    }

    // Önce açılış fotoğrafı gelsin (damla fotoğrafın üstüne düşsün), en çok 1,6 sn bekle
    var foto = acilis.querySelector(".acilis-img");
    if (foto && !foto.classList.contains("yuklendi") && !damlaBasla.fotoBekledi) {
      damlaBasla.fotoBekledi = true;
      damlaIstendi = false;
      var t0 = Date.now();
      var bak = function () {
        var f = acilis.querySelector(".acilis-img");
        if ((f && f.classList.contains("yuklendi")) || Date.now() - t0 > 1600) {
          root.classList.add("damla-bekliyor");
          setTimeout(damlaBasla, 250);
        } else {
          setTimeout(bak, 80);
        }
      };
      bak();
      return;
    }

    // Logo görseli henüz gelmediyse kısa bir süre bekle (konum doğru olsun)
    var img = logo.querySelector("img");
    if (img && !img.complete) {
      var basladi = false;
      var git = function () {
        if (basladi) return;
        basladi = true;
        try { damlaOynat(acilis, logo); } catch (x) { root.classList.remove("damla-bekliyor"); }
      };
      img.addEventListener("load", git);
      img.addEventListener("error", git);
      setTimeout(git, 700);
    } else {
      try { damlaOynat(acilis, logo); } catch (x) { root.classList.remove("damla-bekliyor"); }
    }
  }

  /* ------------------------------------------------------------------------
     2. FANUS: panel açılırken vitrinin kapağı kalkar
     ------------------------------------------------------------------------ */
  function fanusSvg(n, renk) {
    var g = "kf-g" + n;
    return '<svg viewBox="0 0 200 170" width="100%" style="display:block;height:auto;overflow:visible" focusable="false">' +
      '<defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="#fff" stop-opacity=".24"/>' +
        '<stop offset=".45" stop-color="#fff" stop-opacity=".05"/>' +
        '<stop offset="1" stop-color="#fff" stop-opacity=".16"/>' +
      '</linearGradient></defs>' +
      '<path d="M22 156C22 84 58 40 100 40s78 44 78 116z" fill="url(#' + g + ')" stroke="' + renk + '" stroke-width="2.2"/>' +
      '<path d="M96 40v-8h8v8" fill="none" stroke="' + renk + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<circle cx="100" cy="24" r="8" fill="url(#' + g + ')" stroke="' + renk + '" stroke-width="2.2"/>' +
      '<path d="M50 140C47 100 60 70 84 54" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M140 66c8 8 14 20 16 34" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M12 157h176" fill="none" stroke="' + renk + '" stroke-width="2.4" stroke-linecap="round"/>' +
    '</svg>';
  }

  // Yılbaşı: fanus kar küresine döner
  function kureSvg(n) {
    var g = "kc-g" + n, renk = "#E8CF95";
    return '<svg viewBox="0 0 200 170" width="100%" style="display:block;height:auto;overflow:visible" focusable="false">' +
      '<defs><radialGradient id="' + g + '" cx=".38" cy=".34" r=".75">' +
        '<stop offset="0" stop-color="#fff" stop-opacity=".26"/>' +
        '<stop offset=".6" stop-color="#fff" stop-opacity=".06"/>' +
        '<stop offset="1" stop-color="#CFE0F2" stop-opacity=".18"/>' +
      '</radialGradient></defs>' +
      '<circle cx="100" cy="84" r="64" fill="url(#' + g + ')" stroke="' + renk + '" stroke-width="1.4"/>' +
      '<path d="M62 138Q100 154 138 138L148 162H52z" fill="rgba(201,164,92,.28)" stroke="' + renk + '" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<path d="M56 74C58 54 72 36 94 30" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M146 96c-2 14-9 25-19 32" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2" stroke-linecap="round"/>' +
    '</svg>';
  }

  var sonFanus = 0, fanusKat = null, fanusAnimler = [];

  function fanusTemizle() {
    fanusAnimler.forEach(iptal);
    fanusAnimler = [];
    kaldir(fanusKat);
    fanusKat = null;
  }

  function fanusAc(ev) {
    var d = (ev && ev.detail) || {};
    var gk = d.gorselEl;
    var simdi = Date.now();
    var hizli = simdi - sonFanus < 700; // çok hızlı art arda açılışta atla
    sonFanus = simdi;
    fanusTemizle();
    if (!gk || hizli || azaltilmis() || !animVar()) return;

    var t = tema(), n = ++sayac;
    var renk = t === "sevgililer" ? "#E8CF95" : (t === "anneler" ? "#EFC9B8" : "#E6BE96");

    var kat = document.createElement("div");
    kat.setAttribute("aria-hidden", "true");
    kat.style.cssText = "position:absolute;left:0;top:0;right:0;bottom:0;z-index:3;pointer-events:none;display:flex;align-items:flex-end;justify-content:center;overflow:hidden;border-radius:16px;";
    var kap = document.createElement("div");
    kap.style.cssText = "position:relative;width:60%;max-width:280px;margin-bottom:5%;filter:drop-shadow(0 2px 6px rgba(46,34,32,.45));";
    kap.innerHTML = t === "yilbasi" ? kureSvg(n) : fanusSvg(n, renk);
    kat.appendChild(kap);
    gk.appendChild(kat);
    fanusKat = kat;

    // Temada içerideki süs için biraz daha bekler
    var bekle = t === "yilbasi" ? 750 : (t === "sevgililer" ? 500 : 420);
    olay("katre:fanus", { kap: kap, bekleme: bekle, sure: 450, tema: t });

    try {
      fanusAnimler.push(kat.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 180, easing: "ease-out", fill: "both" }
      ));
      var kalk = kap.animate(
        [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-32%)", opacity: 0 }],
        { duration: 450, delay: 180 + bekle, easing: EGRI, fill: "both" }
      );
      fanusAnimler.push(kalk);
      kalk.onfinish = function () {
        if (fanusKat === kat) fanusTemizle();
      };
    } catch (x) {
      fanusTemizle();
    }
  }

  /* ------------------------------------------------------------------------
     3. KÜÇÜK DOKUNUŞLAR: satır ve öneri kartında kısa basılma
     (vitrin kartlarının basılmasını app.js yönetir)
     ------------------------------------------------------------------------ */
  function basilmaKur() {
    // iOS'ta :active durumunun çalışması için boş dinleyici
    document.addEventListener("touchstart", function () {}, { passive: true });
    if (!window.PointerEvent) return;

    document.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      var h = yakin(e.target, ".urun, .oneri-kart");
      if (!h) return;
      var t0 = Date.now(), birakildi = false;
      h.classList.add("basiliyor");

      function birak() {
        if (birakildi) return;
        birakildi = true;
        h.removeEventListener("pointerup", birak);
        h.removeEventListener("pointercancel", birak);
        h.removeEventListener("pointerleave", birak);
        setTimeout(function () { h.classList.remove("basiliyor"); }, Math.max(0, 130 - (Date.now() - t0)));
      }
      h.addEventListener("pointerup", birak);
      h.addEventListener("pointercancel", birak);
      h.addEventListener("pointerleave", birak);
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     Başlatma
     ------------------------------------------------------------------------ */
  try { basilmaKur(); } catch (x) {}

  document.addEventListener("katre:panel-acildi", function (e) {
    try { fanusAc(e); } catch (x) { fanusTemizle(); }
  });
  document.addEventListener("katre:panel-kapandi", fanusTemizle);

  // Damla: sayfa çizilip tema uygulandıktan sonra (katre:hazir)
  if (window.Katre && window.Katre.hazir) {
    damlaBasla();
  } else {
    document.addEventListener("katre:hazir", damlaBasla);
    window.addEventListener("load", damlaBasla);
  }
})();
