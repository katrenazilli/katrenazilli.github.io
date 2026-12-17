/* ==========================================================================
   Katre · "Listem": misafir beğendiği ürünleri bir listeye ekler, adet ve
   tahmini toplamı görür, siparişi verirken kasaya gösterir. SİPARİŞ DEĞİLDİR:
   hiçbir yere bir şey gönderilmez; liste yalnız bu telefonda (localStorage),
   12 saat sonra kendiliğinden boşalır. app.js'e dokunmaz.
   ========================================================================== */
(function () {
  "use strict";
  var V = window.KATRE;
  if (!V || !V.urunler) return;

  var ANAHTAR = "katre:liste", OMUR = 12 * 3600 * 1000;
  var root = document.documentElement;
  var urunler = {};
  V.urunler.forEach(function (u) { urunler[u.id] = u; });

  var sonUrun = null, rozet = null, kap = null, sayfa = null, kasa = null, acik = false, gecmisVar = false;

  function el(e, s, m) { var x = document.createElement(e); if (s) x.className = s; if (m != null) x.textContent = m; return x; }
  function tl(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " TL"; }
  function azalt() { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function fiyatli(u) { return u && u.fiyat && typeof u.fiyat.deger === "number"; }

  // ---------- saklama ----------
  function oku() {
    try {
      var d = JSON.parse(localStorage.getItem(ANAHTAR) || "null");
      if (!d || !d.t || Date.now() - d.t > OMUR) return {};
      var k = {};
      Object.keys(d.k || {}).forEach(function (id) { if (urunler[id] && d.k[id] > 0) k[id] = Math.min(99, d.k[id] | 0); });
      return k;
    } catch (e) { return {}; }
  }
  var liste = oku();
  function yaz() {
    try {
      if (Object.keys(liste).length) localStorage.setItem(ANAHTAR, JSON.stringify({ t: Date.now(), k: liste }));
      else localStorage.removeItem(ANAHTAR);
    } catch (e) {}
  }
  function adet() { return Object.keys(liste).reduce(function (a, id) { return a + liste[id]; }, 0); }

  // ---------- rozet ----------
  var IKON = '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 8h6M9 11h6M9 14h4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
  function rozetKur() {
    rozet = el("button", "liste-rozet");
    rozet.type = "button";
    rozet.setAttribute("aria-haspopup", "dialog");
    rozet.innerHTML = IKON;
    rozet.appendChild(el("span", "liste-rozet-ad", "Listem"));
    rozet.appendChild(el("span", "liste-rozet-sayi", "0"));
    rozet.addEventListener("click", function () { ac(); });
    document.body.appendChild(rozet);
    rozetGuncelle(false);
  }
  function rozetGuncelle(zipla) {
    var n = adet();
    rozet.querySelector(".liste-rozet-sayi").textContent = String(n);
    rozet.setAttribute("aria-label", "Listem, " + n + " ürün");
    rozet.classList.toggle("gorunur", n > 0);
    root.classList.toggle("liste-dolu", n > 0);
    if (zipla && !azalt()) {
      rozet.classList.remove("zipla"); void rozet.offsetWidth; rozet.classList.add("zipla");
    }
  }

  function birimEk(u) {
    var b = u && u.fiyat && u.fiyat.birim;
    return b && b !== "adet" ? " (" + b + ")" : "";
  }
  // ---------- ürün penceresine "Listeme ekle" ----------
  function ekle(id) {
    liste[id] = Math.min(99, (liste[id] || 0) + 1);
    yaz(); rozetGuncelle(true); bildir((urunler[id] ? urunler[id].ad : "Ürün") + " listenize eklendi · siparişi kasada verin");
  }
  function panelDugmesi() {
    var alt = document.querySelector("#panel .panel-alt");
    if (!alt || alt.querySelector(".liste-ekle")) return;
    // Yedek: ürün adı pencere başlığından bulunur
    var baslik = document.querySelector("#panel .panel-ad");
    if (baslik) {
      var ad = baslik.textContent.trim();
      for (var k in urunler) if (urunler[k].ad === ad) { sonUrun = k; break; }
    }
    if (!sonUrun || !urunler[sonUrun]) return;
    if (urunler[sonUrun].fiyat && urunler[sonUrun].fiyat.yazi === "Siparişle") return; // özel pasta önceden, WhatsApp'tan
    var id = sonUrun;
    var d = el("button", "dugme dugme--cizgi dugme--tam liste-ekle");
    d.type = "button";
    d.innerHTML = '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    d.appendChild(el("span", "", "Listeme ekle"));
    d.addEventListener("click", function () { ekle(id); });
    alt.insertBefore(d, alt.firstChild);
    alt.classList.add("liste-var");
  }
  // Hangi ürün açılıyor: tıklanan [data-urun] ya da Katre.panelAc
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-urun]") : null;
    if (t) sonUrun = t.getAttribute("data-urun");
  }, true);
  function panelAcSar() {
    if (!window.Katre || !Katre.panelAc || Katre.panelAc.__liste) return;
    var asil = Katre.panelAc;
    Katre.panelAc = function (id) { sonUrun = id; return asil.apply(this, arguments); };
    Katre.panelAc.__liste = true;
  }

  // ---------- kısa bildirim ----------
  var bildirimEl = null, bildirimZaman = 0;
  function bildir(m) {
    if (!bildirimEl) {
      bildirimEl = el("div", "liste-bildirim");
      bildirimEl.setAttribute("role", "status");
      bildirimEl.setAttribute("aria-live", "polite");
      document.body.appendChild(bildirimEl);
    }
    bildirimEl.textContent = m;
    bildirimEl.classList.add("gorunur");
    clearTimeout(bildirimZaman);
    bildirimZaman = setTimeout(function () { bildirimEl.classList.remove("gorunur"); }, 1800);
  }

  // ---------- liste penceresi (fiş) ----------
  function kur() {
    if (kap) return;
    kap = el("div", "liste");
    kap.hidden = true;
    var ort = el("div", "liste-ort");
    ort.addEventListener("click", function () { kapat(); });
    sayfa = el("div", "liste-fis");
    sayfa.setAttribute("role", "dialog");
    sayfa.setAttribute("aria-modal", "true");
    sayfa.setAttribute("aria-labelledby", "liste-baslik");
    sayfa.tabIndex = -1;
    kap.appendChild(ort);
    kap.appendChild(sayfa);
    document.body.appendChild(kap);
    kap.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); kapat(); } });
  }

  function ciz() {
    sayfa.innerHTML = "";
    var x = el("button", "kapat-dugme liste-kapat");
    x.type = "button";
    x.setAttribute("aria-label", "Listeyi kapat");
    x.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
    x.addEventListener("click", function () { kapat(); });
    sayfa.appendChild(x);

    var ic = el("div", "liste-ic");
    var bas = el("header", "liste-bas");
    var h = el("h2", "liste-baslik", "Listem");
    h.id = "liste-baslik";
    bas.appendChild(h);
    bas.appendChild(el("p", "liste-alt", "Siparişinizi kasada verirken bu listeyi gösterebilirsiniz."));
    ic.appendChild(bas);

    var ids = Object.keys(liste);
    if (!ids.length) {
      ic.appendChild(el("p", "liste-bos", "Listeniz boş. Beğendiğiniz ürünün penceresinde \"Listeme ekle\"ye dokunun."));
      sayfa.appendChild(ic);
      return;
    }
    var ul = el("ul", "liste-satirlar");
    ul.setAttribute("role", "list");
    var toplam = 0, sorulacak = 0, ornek = false;
    ids.forEach(function (id) {
      var u = urunler[id], n = liste[id];
      var li = el("li", "liste-satir");
      var ad = el("div", "liste-ad");
      ad.appendChild(el("span", "liste-ad-yazi", u.ad + birimEk(u)));
      var t = el("span", "liste-tutar");
      if (fiyatli(u)) {
        toplam += u.fiyat.deger * n;
        if (u.fiyat.tur === "ornek") ornek = true;
        t.textContent = tl(u.fiyat.deger * n);
      } else {
        sorulacak++;
        t.textContent = "fiyatı sorulacak";
        t.classList.add("liste-tutar--sor");
      }
      ad.appendChild(t);
      li.appendChild(ad);

      var ad2 = el("div", "liste-adet");
      var eksi = el("button", "liste-adet-dugme", "−");
      eksi.type = "button";
      eksi.setAttribute("aria-label", u.ad + " bir azalt");
      var sayi = el("span", "liste-adet-sayi", String(n));
      var arti = el("button", "liste-adet-dugme", "+");
      arti.type = "button";
      arti.setAttribute("aria-label", u.ad + " bir artır");
      var sil = el("button", "liste-sil", "Sil");
      sil.type = "button";
      sil.setAttribute("aria-label", u.ad + " listeden sil");
      eksi.addEventListener("click", function () { degis(id, -1); });
      arti.addEventListener("click", function () { degis(id, +1); });
      sil.addEventListener("click", function () { degis(id, -999); });
      ad2.appendChild(eksi); ad2.appendChild(sayi); ad2.appendChild(arti); ad2.appendChild(sil);
      li.appendChild(ad2);
      ul.appendChild(li);
    });
    ic.appendChild(ul);

    var tp = el("div", "liste-toplam");
    tp.appendChild(el("span", "liste-toplam-yazi", "Tahmini toplam"));
    tp.appendChild(el("span", "liste-toplam-tutar", toplam ? tl(toplam) + (sorulacak ? " +" : "") : "Kasada"));
    ic.appendChild(tp);
    var notlar = [];
    if (sorulacak) notlar.push(sorulacak + " ürünün fiyatı kasada sorulacak; toplama eklenmedi.");
    notlar.push(ornek ? "Fiyatlar örnektir; güncel fiyat kasadadır." : "Güncel fiyat kasadadır.");
    notlar.push("Bu bir sipariş değildir; liste yalnız bu telefonda durur.");
    notlar.forEach(function (m) { ic.appendChild(el("p", "liste-not", m)); });

    var dug = el("div", "liste-dugmeler");
    var goster = el("button", "dugme dugme--ana dugme--tam liste-goster", "Kasaya göster");
    goster.type = "button";
    goster.addEventListener("click", kasaAc);
    var temiz = el("button", "liste-temizle", "Listeyi temizle");
    temiz.type = "button";
    temiz.addEventListener("click", function () {
      if (temiz.getAttribute("data-onay") === "1") {
        liste = {}; yaz(); rozetGuncelle(false); ciz();
      } else {
        temiz.setAttribute("data-onay", "1");
        temiz.textContent = "Emin misiniz? Tekrar dokunun";
        setTimeout(function () { if (temiz.isConnected) { temiz.removeAttribute("data-onay"); temiz.textContent = "Listeyi temizle"; } }, 3500);
      }
    });
    dug.appendChild(goster);
    dug.appendChild(temiz);
    ic.appendChild(dug);
    sayfa.appendChild(ic);
  }
  function degis(id, d) {
    var ic = sayfa && sayfa.querySelector(".liste-ic"), y = ic ? ic.scrollTop : 0;
    var n = (liste[id] || 0) + d;
    if (n <= 0) delete liste[id]; else liste[id] = Math.min(99, n);
    yaz(); rozetGuncelle(false); ciz();
    ic = sayfa && sayfa.querySelector(".liste-ic"); if (ic) ic.scrollTop = y;
  }

  // ---------- kasaya göster: büyük, sade fiş ----------
  function kasaAc() {
    kasa = el("div", "liste-kasa");
    kasa.setAttribute("role", "dialog");
    kasa.setAttribute("aria-modal", "true");
    kasa.setAttribute("aria-label", "Kasaya gösterilecek liste");
    kasa.tabIndex = -1;
    var ic = el("div", "liste-kasa-ic");
    ic.appendChild(el("p", "liste-kasa-ust", "Katre · Listem"));
    var toplam = 0, sorulacak = 0, ornekK = false;
    Object.keys(liste).forEach(function (id) {
      var u = urunler[id], n = liste[id];
      var r = el("div", "liste-kasa-satir");
      r.appendChild(el("span", "liste-kasa-adet", n + " ×"));
      r.appendChild(el("span", "liste-kasa-ad", u.ad + birimEk(u)));
      ic.appendChild(r);
      if (fiyatli(u)) { toplam += u.fiyat.deger * n; if (u.fiyat.tur === "ornek") ornekK = true; } else sorulacak++;
    });
    ic.appendChild(el("p", "liste-kasa-toplam", toplam ? "Tahmini " + tl(toplam) + (sorulacak ? " + sorulacak" : "") : "Fiyat kasada sorulacak"));
    if (ornekK) ic.appendChild(el("p", "liste-kasa-not", "Örnek fiyatlarla; güncel fiyat kasadadır."));
    var geri = el("button", "dugme dugme--ana dugme--tam liste-kasa-geri", "Listeye dön");
    geri.type = "button";
    geri.addEventListener("click", kasaKapat);
    ic.appendChild(geri);
    kasa.appendChild(ic);
    document.body.appendChild(kasa);
    requestAnimationFrame(function () { kasa.classList.add("acik"); try { kasa.focus({ preventScroll: true }); } catch (e) {} });
  }
  function kasaKapat() {
    if (!kasa) return;
    var k = kasa; kasa = null;
    k.classList.remove("acik");
    setTimeout(function () { k.remove(); }, azalt() ? 120 : 320);
  }

  function ac() {
    kur();
    if (acik) return;
    acik = true;
    ciz();
    kap.hidden = false;
    root.classList.add("liste-acik");
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      kap.classList.add("acik");
      try { sayfa.focus({ preventScroll: true }); } catch (e) {}
    }); });
    try { history.pushState({ katreListe: 1 }, ""); gecmisVar = true; } catch (e) { gecmisVar = false; }
  }
  function kapat(gecmisten) {
    if (!acik) return;
    kasaKapat();
    acik = false;
    kap.classList.remove("acik");
    root.classList.remove("liste-acik");
    setTimeout(function () { if (!acik) kap.hidden = true; }, azalt() ? 140 : 420);
    if (gecmisVar && !gecmisten) { try { history.back(); } catch (e) {} }
    gecmisVar = false;
    if (rozet) try { rozet.focus({ preventScroll: true }); } catch (e) {}
  }
  window.addEventListener("popstate", function () {
    if (kasa) { kasaKapat(); if (acik) { try { history.pushState({ katreListe: 1 }, ""); } catch (x) {} } return; }
    if (acik) kapat(true);
  });

  // ---------- başlat ----------
  function basla() {
    if (rozet) return;
    panelAcSar();
    rozetKur();
    var alt = document.querySelector("#panel .panel-alt");
    if (alt && "MutationObserver" in window) new MutationObserver(panelDugmesi).observe(alt, { childList: true });
    document.addEventListener("katre:panel-acildi", function (e) {
      if (e.detail && e.detail.urun && e.detail.urun.id) sonUrun = e.detail.urun.id;
      panelDugmesi();
    });
    if (window.Katre) { Katre.listeAc = ac; Katre.listeKapat = kapat; }
  }
  if (window.Katre && Katre.hazir) basla();
  document.addEventListener("katre:hazir", basla);
  if (document.readyState !== "loading") setTimeout(basla, 0);
  else document.addEventListener("DOMContentLoaded", function () { setTimeout(basla, 0); });
})();
