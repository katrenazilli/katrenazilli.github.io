/* ==========================================================================
   Katre · kâğıt menü: vitrinin başındaki düğmeyle açılan, bütün menünün
   tek sayfada görüldüğü sade "kâğıt" liste. Veri: window.KATRE.
   app.js'e dokunmaz; yalnız Katre.panelAc'ı (varsa) kullanır.
   ========================================================================== */
(function () {
  "use strict";
  var V = window.KATRE;
  if (!V || !V.urunler || !V.bolumler) return;

  var root = document.documentElement;
  var kap = null, yaprak = null, acanDugme = null, gecmisVar = false, acik = false, sonKaydir = 0;

  function el(etiket, sinif, metin) {
    var e = document.createElement(etiket);
    if (sinif) e.className = sinif;
    if (metin != null) e.textContent = metin;
    return e;
  }
  function tl(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " TL";
  }

  var IKON_KAGIT = '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M7 3.5h7.5L18.5 7.5V20a.5.5 0 0 1-.5.5H7a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>' +
    '<path d="M14.5 3.5v4h4M9 11h6.5M9 14h6.5M9 17h4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
  var IKON_X = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

  function kur() {
    if (kap) return;
    var k = V.kimlik || {}, n = V.notlar || {};
    kap = el("div", "kagit");
    kap.id = "kagit";
    kap.hidden = true;
    var ort = el("div", "kagit-ort");
    ort.addEventListener("click", function () { kapat(); });
    yaprak = el("div", "kagit-yaprak");
    yaprak.setAttribute("role", "dialog");
    yaprak.setAttribute("aria-modal", "true");
    yaprak.setAttribute("aria-labelledby", "kagit-baslik");
    yaprak.tabIndex = -1;

    var x = el("button", "kapat-dugme kagit-kapat");
    x.type = "button";
    x.setAttribute("aria-label", "Kâğıt menüyü kapat");
    x.innerHTML = IKON_X;
    x.addEventListener("click", function () { kapat(); });

    var ic = el("div", "kagit-ic");
    var bas = el("header", "kagit-bas");
    if (k.logo) {
      var img = el("img", "kagit-logo");
      img.alt = "";
      img.decoding = "async";
      img.src = k.logo + "-240.webp";
      img.addEventListener("error", function () { img.remove(); });
      bas.appendChild(img);
    }
    var h = el("h2", "kagit-baslik", "Menü");
    h.id = "kagit-baslik";
    bas.appendChild(h);
    if (k.yer) bas.appendChild(el("p", "kagit-yer", k.yer));
    bas.appendChild(el("span", "kagit-cizgi"));
    ic.appendChild(bas);

    var ornekVar = false;
    V.bolumler.forEach(function (b) {
      var liste = V.urunler.filter(function (u) { return u.bolum === b.id; });
      if (!liste.length) return;
      var s = el("section", "kagit-bolum");
      s.appendChild(el("h3", "kagit-bolum-ad", b.ad));
      var ul = el("ul", "kagit-liste");
      ul.setAttribute("role", "list");
      liste.forEach(function (u) {
        var li = el("li");
        var d = el("button", "kagit-satir");
        d.type = "button";
        d.setAttribute("data-urun", u.id);
        if (u.gorsel) {
          var r = el("img", "kagit-foto");
          r.alt = "";
          r.loading = "lazy";
          r.decoding = "async";
          r.width = 50; r.height = 50;
          r.src = u.gorsel + "-240.webp";
          r.addEventListener("error", function () { r.remove(); });
          d.appendChild(r);
          d.classList.add("kagit-satir--foto");
        } else if (V.urunler.some(function (x) { return x.gorsel; })) {
          /* fotoğrafı olmayan ürün: hizayı bozmamak için baş harfli sade daire */
          var bh = el("span", "kagit-foto kagit-foto--harf", (u.ad || "").charAt(0));
          bh.setAttribute("aria-hidden", "true");
          d.appendChild(bh);
          d.classList.add("kagit-satir--foto");
        }
        d.appendChild(el("span", "kagit-ad", u.ad));
        d.appendChild(el("span", "kagit-nokta"));
        var f = el("span", "kagit-fiyat");
        if (u.fiyat && u.fiyat.deger != null && u.fiyat.deger !== "") {
          f.textContent = tl(u.fiyat.deger);
          if (u.fiyat.birim && u.fiyat.birim !== "adet") f.appendChild(el("span", "kagit-birim", " / " + u.fiyat.birim));
          if (u.fiyat.tur === "ornek") {
            ornekVar = true;
            var y = el("sup", "kagit-yildiz", "*");
            y.setAttribute("aria-label", "örnek fiyat");
            f.appendChild(y);
          }
        } else {
          f.textContent = (u.fiyat && u.fiyat.yazi) || "—";
          f.classList.add("kagit-fiyat--yok");
        }
        d.appendChild(f);
        d.addEventListener("click", function () { urunAc(u.id); });
        li.appendChild(d);
        ul.appendChild(li);
      });
      s.appendChild(ul);
      ic.appendChild(s);
    });

    var alt = el("footer", "kagit-alt");
    if (ornekVar) alt.appendChild(el("p", "", "* " + (n.fiyat_notu || "Örnek fiyat")));
    if (n.yasal) alt.appendChild(el("p", "", n.yasal));
    if (n.atif) alt.appendChild(el("p", "kagit-atif", n.atif));
    var saat = saatYazi();
    if (saat) alt.appendChild(el("p", "kagit-saat", saat));
    if (k.adres) alt.appendChild(el("p", "", k.adres));
    ic.appendChild(alt);

    yaprak.appendChild(x);
    yaprak.appendChild(ic);
    kap.appendChild(ort);
    kap.appendChild(yaprak);
    document.body.appendChild(kap);

    kap.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); kapat(); return; }
      if (e.key !== "Tab") return;
      var o = yaprak.querySelectorAll("button");
      if (!o.length) return;
      var ilk = o[0], son = o[o.length - 1];
      if (e.shiftKey && document.activeElement === ilk) { e.preventDefault(); son.focus(); }
      else if (!e.shiftKey && document.activeElement === son) { e.preventDefault(); ilk.focus(); }
    });
  }

  function saatYazi() {
    var s = V.saatler || [];
    if (s.length === 7 && s.every(function (g) { return g.acilis === s[0].acilis && g.kapanis === s[0].kapanis; })) {
      return "Her gün " + s[0].acilis.replace(":", ".") + "–" + s[0].kapanis.replace(":", ".");
    }
    return "";
  }

  function ac(dugme) {
    kur();
    if (acik) return;
    acik = true;
    acanDugme = dugme || null;
    kap.hidden = false;
    root.classList.add("kagit-acik");
    yaprak.querySelector(".kagit-ic").scrollTop = sonKaydir || 0;
    sonKaydir = 0;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        kap.classList.add("acik");
        try { yaprak.focus({ preventScroll: true }); } catch (x) { yaprak.focus(); }
      });
    });
    try {
      history.pushState({ katreKagit: 1 }, "");
      gecmisVar = true;
    } catch (x) { gecmisVar = false; }
  }

  function kapat(gecmisten) {
    if (!acik) return;
    acik = false;
    kap.classList.remove("acik");
    root.classList.remove("kagit-acik");
    var bitir = function () { if (!acik) kap.hidden = true; };
    var azalt = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(bitir, azalt ? 160 : 420);
    if (gecmisVar && !gecmisten) {
      gecmisVar = false;
      try { history.back(); } catch (x) {}
    }
    gecmisVar = false;
    if (acanDugme && acanDugme.focus) {
      try { acanDugme.focus({ preventScroll: true }); } catch (x) {}
    }
  }

  function urunAc(id) {
    var ic = kap && kap.querySelector(".kagit-ic");
    sonKaydir = ic ? ic.scrollTop : 0;
    kapat();
    if (window.Katre && typeof Katre.panelAc === "function") {
      setTimeout(function () { Katre.panelAc(id); }, 380);
    }
  }

  window.addEventListener("popstate", function () {
    if (acik) kapat(true);
  });

  function dugmeKoy() {
    var v = document.getElementById("vitrin");
    if (!v || v.hidden || v.querySelector(".kagit-ac")) return;
    var d = el("button", "kagit-ac");
    d.type = "button";
    d.setAttribute("aria-haspopup", "dialog");
    d.innerHTML = IKON_KAGIT;
    var m = el("span", "kagit-ac-metin");
    m.appendChild(el("span", "kagit-ac-ana", "Kâğıt menü"));
    m.appendChild(el("span", "kagit-ac-alt", "Hepsi tek sayfada"));
    d.appendChild(m);
    d.addEventListener("click", function () { ac(d); });
    var bas = v.querySelector(".bolum-bas");
    if (bas && bas.parentNode === v) v.insertBefore(d, bas.nextSibling);
    else v.insertBefore(d, v.firstChild);
  }

  function basla() {
    dugmeKoy();
  }
  if (window.Katre && Katre.hazir) basla();
  document.addEventListener("katre:hazir", basla);
  if (document.readyState !== "loading") setTimeout(basla, 0);
  else document.addEventListener("DOMContentLoaded", function () { setTimeout(basla, 0); });

  if (window.Katre) {
    Katre.kagitAc = function () { ac(); };
    Katre.kagitKapat = function () { kapat(); };
  }
})();
