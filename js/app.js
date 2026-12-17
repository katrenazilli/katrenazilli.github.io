/* ==========================================================================
   Katre Butik Pastane · QR menü · app.js (Aşama 6)
   Veriden sayfayı çizer; saat/durum, gündüz-akşam, ana ekran ve üstüne
   açılan ekranlar (adres, geri tuşu, kenardan çekme), ürün paneli, yorum
   penceresi, önizleme ve window.Katre sözleşmesini kurar.
   HTML yapısı site.css başındaki sözleşmeyle birebir aynıdır.
   Eski Android uyumu için bilerek ES5 yazıldı.
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     0. Sabitler ve ortak durum
     ------------------------------------------------------------------------ */
  var root = document.documentElement;
  var veri = window.KATRE || null;
  var Katre = window.Katre = (window.Katre && typeof window.Katre === "object") ? window.Katre : {};

  var NS = "http://www.w3.org/2000/svg";
  var GUNLER = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
  var TEMALAR = ["yok", "yilbasi", "sevgililer", "anneler"];
  var ONIZ_ANAHTAR = "katre:onizleme";
  var ONIZ_SECENEK = [
    ["gunduz", "Gündüz"],
    ["aksam", "Akşam"],
    ["yilbasi", "Yılbaşı"],
    ["sevgililer", "Sevgililer Günü"],
    ["anneler", "Anneler Günü"]
  ];

  var SZ_KART = "(min-width:480px) 222px, calc(50vw - 26px)";
  var SZ_GENIS = "(min-width:480px) 480px, 100vw";

  var SZ_PANEL = "(min-width:480px) 440px, calc(100vw - 40px)";
  var SZ_SATIR = "64px";
  var SZ_KUCUK = "60px";
  var SZ_OZEL = "(min-width:480px) 330px, 72vw";

  // Ekranlar: kısa ad -> adres adı (bölümler "b-<id>")
  var KISA = { mutfak: "mutfak-ekran", ozel: "ozel-ekran", ziyaret: "ziyaret-ekran" };
  var KENAR_ALAN = 24;     // sol kenardan çekme bölgesi (px)
  var KAPAT_ORAN = 0.35;   // bu oranı geçen çekme ekranı kapatır
  var BASILMA = 120;       // kart basılma süresi (ms)

  // Simgeler: 24x24, çizgi stili (yıldız hariç, o dolu)
  var IKONLAR = {
    yol: ["M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z", "M12 12.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z"],
    ara: ["M5.2 4h3.3l1.6 4-2 1.3a11 11 0 0 0 5.6 5.6l1.3-2 4 1.6v3.3a1.8 1.8 0 0 1-2 1.8A15.5 15.5 0 0 1 3.4 6a1.8 1.8 0 0 1 1.8-2z"],
    insta: ["M7.5 3.5h9a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z", "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M17 7.2h.01"],
    wa: ["M4 20l1.2-4.1A8 8 0 1 1 8.2 18.8L4 20z", "M9 12h.01M12 12h.01M15 12h.01"],
    asagi: ["M6 9.5l6 6 6-6"],
    ileri: ["M9.5 6l6 6-6 6"],
    yildiz: ["M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8L12 2.5z"]
  };

  var urunHarita = {};      // id -> ürün
  var gruplar = {};         // bölüm id -> ürün dizisi
  var bolumSirasi = [];     // çizilen bölüm id'leri
  var bolumBilgi = {};      // bölüm id -> { sec, ad, baslikEl }
  var SAYFA = {};           // "mutfak-ekran" -> { tur, el, baslik, baslikEl }
  var yongalar = {};        // bölüm id -> yonga düğmesi
  var aktifId = null;       // etkin yonga

  var sutunEl, anaEl, oneriEl, cubukKaydir, cubukCizgi, saatUl;
  var ekranEl, ekranKutu, ekranOrt, ekranAdEl, kaydirEl, icerikEl, ekranBolumEl;

  var sayfaListesi = [];
  var panelEl, panelKutu, yorumEl, yorumKutu;
  var panelKaplama = null, yorumKaplama = null;
  var suUrun = null, suGorselKap = null;

  var belirObs = null, baslikObs = null;
  var sonOto = null, sonHaftaGunu = 0, durumAnahtari = "\u0000";
  var gecisZaman = 0;
  var cizildi = false, hazirBildirildi = false, domHazir = document.readyState === "complete";

  // Ekran durumu
  var ekranAcik = false, simdiki = null, ekranGecmis = false;
  var ekranZaman = 0, degisZaman = 0, sonKapanis = 0;
  var surukleniyor = false, oncekiOdak = null, basiliyor = false;

  /* ------------------------------------------------------------------------
     1. Küçük yardımcılar
     ------------------------------------------------------------------------ */
  function $(sec, kok) { return (kok || document).querySelector(sec); }

  function el(etiket, sinif, metin) {
    var e = document.createElement(etiket);
    if (sinif) e.className = sinif;
    if (metin !== undefined && metin !== null) e.textContent = metin;
    return e;
  }

  function temizle(e) {
    while (e && e.firstChild) e.removeChild(e.firstChild);
  }

  function yakin(e, sec) {

    while (e && e.nodeType === 1) {
      var m = e.matches || e.webkitMatchesSelector || e.msMatchesSelector;
      if (m && m.call(e, sec)) return e;
      e = e.parentNode;
    }
    return null;
  }

  function azaltilmis() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function guvenli(ad, fn) {
    try { fn(); } catch (hata) {
      if (window.console && console.warn) console.warn("[Katre] " + ad + " çizilemedi:", hata);
    }
  }

  function olay(ad, detay) {
    var o;
    try {
      o = new CustomEvent(ad, { detail: detay || {} });
    } catch (e) {
      o = document.createEvent("CustomEvent");
      o.initCustomEvent(ad, false, false, detay || {});
    }
    document.dispatchEvent(o);
  }

  function depoOku(anahtar) {
    try { return window.sessionStorage.getItem(anahtar); } catch (e) { return null; }
  }

  function depoYaz(anahtar, deger) {
    try { window.sessionStorage.setItem(anahtar, deger); } catch (e) {}
  }

  // 4.2 -> "4,2"; 1400 -> "1.400"
  function sayi(n) {
    n = Math.round(Number(n) * 100) / 100;
    var p = String(n).split(".");
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return p.join(",");
  }

  function sayiMi(d) {
    return d !== null && d !== undefined && d !== "" && isFinite(Number(d));
  }

  // Türkçe büyük baş harf
  function harf(ad) {
    var h = String(ad || "").replace(/^\s+/, "").charAt(0);
    return h ? h.toLocaleUpperCase("tr") : "";
  }

  function adTam() {
    var k = (veri && veri.kimlik) || {};
    return ((k.ad || "") + " " + (k.altad || "")).replace(/^\s+|\s+$/g, "");
  }

  function waLink(mesaj) {
    var n = String(((veri && veri.kimlik) || {}).whatsapp || "").replace(/\D/g, "");
    return n ? "https://wa.me/" + n + "?text=" + encodeURIComponent(mesaj) : "";
  }


  function srcset(yol) {
    return yol + "-240.webp 240w, " + yol + "-800.webp 800w, " + yol + "-1600.webp 1600w";
  }

  function svg(ad, sinif) {
    var s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    if (sinif !== false) s.setAttribute("class", sinif || "ikon");
    var yollar = IKONLAR[ad] || [];
    for (var i = 0; i < yollar.length; i++) {
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", yollar[i]);
      s.appendChild(p);
    }
    return s;
  }

  function ayrac() {
    var s = el("span", "ayrac");
    s.setAttribute("aria-hidden", "true");
    return s;
  }

  function bolumBas(baslikId, metin) {
    var h = el("header", "bolum-bas");
    var b = el("h2", "baslik", metin);
    b.id = baslikId;
    h.appendChild(b);
    h.appendChild(ayrac());
    return h;

  }

  function disLink(a) {
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener noreferrer");
    return a;
  }

  // Arka plandaki katmanı erişilemez yapar (inert yoksa ekran okuyucudan gizler)
  function etkisiz(e, evet) {
    if (!e) return;
    if ("inert" in e) e.inert = !!evet;
    else if (evet) e.setAttribute("aria-hidden", "true");
    else e.removeAttribute("aria-hidden");
  }

  /* ------------------------------------------------------------------------
     2. Görsel (yedekli) ve logo
     ------------------------------------------------------------------------ */
  function gorselYap(yol, o) {
    o = o || {};
    var kap = el("span", "gorsel" + (o.yuvarlak ? " gorsel--yuvarlak" : "") + (o.sinif ? " " + o.sinif : ""));
    kap.setAttribute("data-harf", o.harf || "");
    if (!yol) {
      kap.className += " gorsel--yedek";
      return kap;
    }
    var img = document.createElement("img");
    img.alt = o.alt || "";
    img.setAttribute("sizes", o.sizes || "100vw");
    img.setAttribute("srcset", srcset(yol));
    img.setAttribute("loading", "lazy");

    img.setAttribute("decoding", "async");
    img.addEventListener("load", function () {
      kap.classList.add("yuklendi");
    });
    img.addEventListener("error", function () {
      kap.classList.remove("yuklendi");
      kap.classList.add("gorsel--yedek");
      if (img.parentNode) img.parentNode.removeChild(img);
    });
    img.src = yol + "-800.webp";
    kap.appendChild(img);
    return kap;
  }

  function logoYazi() {
    var k = (veri && veri.kimlik) || {};
    var s = el("span", "logo-yazi");
    s.appendChild(el("span", "logo-yazi-ad", k.ad || ""));
    if (k.altad) s.appendChild(el("span", "logo-yazi-alt", k.altad));
    return s;
  }

  function logoImg(yol, sinif, alt, sizes, hata) {
    var img = document.createElement("img");
    img.className = sinif;
    img.alt = alt;
    img.setAttribute("sizes", sizes);
    img.setAttribute("srcset", srcset(yol));
    img.setAttribute("decoding", "async");
    // Ağ takılırsa bir kez yeniden dene; yine olmazsa yazı logoya düş
    var deneme = 0;
    img.addEventListener("error", function () {

      if (deneme++ < 1) {
        setTimeout(function () { img.removeAttribute("srcset"); img.src = yol + "-800.webp?y=1"; }, 500);
        return;
      }
      hata(img);
    });
    img.src = yol + "-800.webp";
    return img;
  }

  /* ------------------------------------------------------------------------
     3. İstanbul saati, açık/kapalı durumu, gündüz/akşam kuralı
     ------------------------------------------------------------------------ */
  function istanbul() {
    var t = new Date(Date.now() + 3 * 3600 * 1000); // UTC+3, yaz saati yok
    var g = t.getUTCDay();
    return {
      ay: t.getUTCMonth() + 1,
      haftaGunu: g === 0 ? 7 : g,
      saat: t.getUTCHours(),
      dkToplam: t.getUTCHours() * 60 + t.getUTCMinutes()
    };
  }

  // Ekim–Mart 17.00, Nisan–Eylül 19.00'dan sabah 07.00'ye kadar akşam
  function otoZaman() {
    var i = istanbul();
    var esik = (i.ay >= 10 || i.ay <= 3) ? 17 : 19;
    return (i.saat >= esik || i.saat < 7) ? "aksam" : "gunduz";
  }

  function dkCoz(s) {

    var m = /^(\d{1,2}):(\d{2})$/.exec(String(s || ""));
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }

  function saatYaz(s) { return String(s).replace(":", "."); }

  // Türkçe ek: son okunan sayıya göre -e/-a ve -de/-da
  var DAT_B = { 1: "e", 2: "ye", 3: "e", 4: "e", 5: "e", 6: "ya", 7: "ye", 8: "e", 9: "a" };
  var DAT_O = { 0: "a", 1: "a", 2: "ye", 3: "a", 4: "a", 5: "ye" };
  var BUL_B = { 1: "de", 2: "de", 3: "te", 4: "te", 5: "te", 6: "da", 7: "de", 8: "de", 9: "da" };
  var BUL_O = { 0: "da", 1: "da", 2: "de", 3: "da", 4: "ta", 5: "de" };

  function saatEki(s, tur) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(s));
    if (!m) return "";
    var h = Number(m[1]), d = Number(m[2]);
    var n = d !== 0 ? d : h;
    var b = tur === "bulunma" ? BUL_B : DAT_B;
    var o = tur === "bulunma" ? BUL_O : DAT_O;
    return n % 10 ? b[n % 10] : o[n / 10];
  }

  function gunBul(hg) {
    var l = (veri && veri.saatler) || [];
    for (var i = 0; i < l.length; i++) if (l[i] && Number(l[i].gun) === hg) return l[i];
    return null;
  }

  function durumHesapla() {
    if (!veri || !veri.saatler || !veri.saatler.length) return null;
    var i = istanbul(), simdi = i.dkToplam;


    // Dünden gece yarısını aşan vardiya
    var dun = gunBul(i.haftaGunu === 1 ? 7 : i.haftaGunu - 1);
    if (dun) {
      var da = dkCoz(dun.acilis), dk = dkCoz(dun.kapanis);
      if (da !== null && dk !== null && dk <= da && simdi < dk) return { acik: true, kapanis: dun.kapanis };
    }

    var bugun = gunBul(i.haftaGunu);
    if (bugun) {
      var a = dkCoz(bugun.acilis), k = dkCoz(bugun.kapanis);
      if (a !== null && k !== null) {
        if (k <= a) k += 1440;
        if (simdi >= a && simdi < k) return { acik: true, kapanis: bugun.kapanis };
        if (simdi < a) return { acik: false, ne: "Bugün", acilis: bugun.acilis };
      }
    }

    for (var n = 1; n <= 7; n++) {
      var hg = ((i.haftaGunu - 1 + n) % 7) + 1;
      var g = gunBul(hg);
      if (g && dkCoz(g.acilis) !== null) {
        return { acik: false, ne: n === 1 ? "Yarın" : GUNLER[hg - 1] + " günü", acilis: g.acilis };
      }
    }
    return null;
  }

  function durumGuncelle() {
    var kap = document.getElementById("acilis-durum");
    if (!kap) return;
    var d = durumHesapla();
    var anahtar = d ? (d.acik ? "a|" + d.kapanis : "k|" + d.ne + "|" + d.acilis) : "";

    if (anahtar === durumAnahtari) return;
    durumAnahtari = anahtar;

    temizle(kap);
    kap.className = "durum";
    if (!d) return;

    kap.className = "durum " + (d.acik ? "durum--acik" : "durum--kapali");
    var nokta = el("span", "durum-nokta");
    nokta.setAttribute("aria-hidden", "true");
    kap.appendChild(nokta);
    kap.appendChild(el("span", "durum-ana", d.acik ? "Şu an açık" : "Şu an kapalı"));
    var ay = el("span", "durum-ayrac", "·");
    ay.setAttribute("aria-hidden", "true");
    kap.appendChild(ay);
    var ek = d.acik
      ? saatYaz(d.kapanis) + "'" + saatEki(d.kapanis, "yonelme") + " kadar"
      : d.ne + " " + saatYaz(d.acilis) + "'" + saatEki(d.acilis, "bulunma") + " açılıyor";
    kap.appendChild(el("span", "durum-ek", ek));
  }

  /* ------------------------------------------------------------------------
     4. Zaman ve tema uygulama (tek yer)
     ------------------------------------------------------------------------ */
  function onizlemeDegeri() {
    if (/[?&]onizleme=0(&|$)/.test(location.search)) return null;
    var o = depoOku(ONIZ_ANAHTAR);
    for (var i = 0; i < ONIZ_SECENEK.length; i++) if (ONIZ_SECENEK[i][0] === o) return o;
    return null;
  }

  function gecisBaslat() {

    if (azaltilmis()) return;
    root.classList.add("renk-gecisi");
    clearTimeout(gecisZaman);
    gecisZaman = setTimeout(function () { root.classList.remove("renk-gecisi"); }, 750);
  }

  function metaGuncelle() {
    var m = document.getElementById("tema-rengi");
    if (!m) return;
    var r = "";
    try { r = window.getComputedStyle(root).getPropertyValue("--tema-rengi").replace(/^\s+|\s+$/g, ""); } catch (e) {}
    if (!r) r = m.getAttribute("data-" + root.getAttribute("data-zaman")) || "";
    if (r) m.setAttribute("content", r);
  }

  function acilisYolu(zaman) {
    var g = (veri && veri.gorseller) || {};
    return zaman === "aksam" ? (g.acilis_aksam || g.acilis_gunduz) : (g.acilis_gunduz || g.acilis_aksam);
  }

  function acilisGorseliKur(zaman) {
    var kap = document.getElementById("acilis-gorsel");
    var yol = acilisYolu(zaman);
    if (!kap || !yol) return;
    var eski = kap.querySelectorAll(".acilis-img");
    if (eski.length && eski[eski.length - 1].getAttribute("data-yol") === yol) return;

    var img = document.createElement("img");
    img.className = "acilis-img";
    img.alt = "";
    img.setAttribute("data-yol", yol);
    img.setAttribute("sizes", SZ_GENIS);

    img.setAttribute("srcset", srcset(yol));
    img.setAttribute("decoding", "async");
    img.setAttribute("fetchpriority", "high");
    img.addEventListener("load", function () {
      img.classList.add("yuklendi");
      // Yeni görsel örttükten sonra eskileri kaldır
      setTimeout(function () {
        var hepsi = kap.querySelectorAll(".acilis-img");
        for (var i = 0; i < hepsi.length; i++) {
          if (hepsi[i] !== img && hepsi[i].parentNode) hepsi[i].parentNode.removeChild(hepsi[i]);
        }
      }, 1000);
    });
    // Ağ takılırsa bir kez yeniden dene (açılış fotoğrafı boş kalmasın)
    var tekrar = 0;
    img.addEventListener("error", function () {
      if (tekrar++ < 1) {
        setTimeout(function () { img.removeAttribute("srcset"); img.src = yol + "-800.webp?y=1"; }, 500);
        return;
      }
      if (img.parentNode) img.parentNode.removeChild(img);
    });
    img.src = yol + "-800.webp";
    kap.appendChild(img);
  }

  function masaZeminKur(zaman) {
    var m = $(".masa-zemin");
    var yol = acilisYolu(zaman);
    if (!m || !yol) return;
    try {
      // Özel özellik içinde göreli adres sorun çıkarabilir: mutlak adres veriyoruz
      var mutlak = new URL(yol + "-240.webp", document.baseURI).href;
      m.style.setProperty("--zemin-url", 'url("' + mutlak + '")');
    } catch (e) {}
  }

  function zamanUygula(ad) {

    if (ad !== "gunduz" && ad !== "aksam") return false;
    var degisti = root.getAttribute("data-zaman") !== ad;
    if (degisti) {
      gecisBaslat();
      root.setAttribute("data-zaman", ad);
    }
    metaGuncelle();
    guvenli("açılış görseli", function () { acilisGorseliKur(ad); });
    masaZeminKur(ad);
    if (degisti) olay("katre:zaman", { zaman: ad });
    return true;
  }

  function temaUygula(ad) {
    if (ad === null || ad === undefined || ad === "") ad = "yok";
    if (TEMALAR.indexOf(ad) < 0) return false;
    var degisti = root.getAttribute("data-tema") !== ad;
    if (degisti) {
      gecisBaslat();
      root.setAttribute("data-tema", ad);
    }
    metaGuncelle();
    if (degisti) olay("katre:tema", { tema: ad });
    return true;
  }

  /* ------------------------------------------------------------------------
     5. Fiyat ve etiketler
     ------------------------------------------------------------------------ */
  function fiyatVar(f) { return !!f && sayiMi(f.deger); }

  function fiyatYap(f, ek) {

    var k = el("span", "fiyat" + (ek ? " " + ek : ""));
    if (!fiyatVar(f)) {
      k.className += " fiyat--yok";
      // Fiyatı olmayan üründe çizgi yerine açık bir söz: "Siparişle" ya da "Sorunuz"
      k.appendChild(el("span", "fiyat-sor", (f && f.yazi) || "Fiyat için sorun"));
      return k;
    }
    k.appendChild(el("span", "fiyat-deger", sayi(f.deger) + " TL"));
    if (f.birim) k.appendChild(el("span", "fiyat-birim", "/ " + f.birim));
    if (f.tur === "ornek") {
      k.appendChild(el("span", "fiyat-ornek", (veri.notlar && veri.notlar.ornek_fiyat) || "Örnek fiyat"));
    }
    return k;
  }

  function etiketlerYap(u, etiket) {
    var yildiz = u.etiket === "yildiz", mevsim = u.mevsim === true;
    if (!yildiz && !mevsim) return null;
    var k = el(etiket, "urun-etiketler");
    if (yildiz) k.appendChild(el("span", "etiket etiket--yildiz", "Öne çıkan"));
    if (mevsim) k.appendChild(el("span", "etiket etiket--mevsim", "Mevsimlik"));
    return k;
  }

  /* ------------------------------------------------------------------------
     6. Belirme (IntersectionObserver)
     ------------------------------------------------------------------------ */
  function belirKur() {
    if (!("IntersectionObserver" in window)) return;
    belirObs = new IntersectionObserver(function (liste) {

      for (var i = 0; i < liste.length; i++) {
        if (liste[i].isIntersecting) {
          liste[i].target.classList.add("gorundu");
          belirObs.unobserve(liste[i].target);
        }
      }
    }, { rootMargin: "0px 0px -5% 0px", threshold: 0 });
  }

  function izle(e, gecikme) {
    if (!e) return e;
    e.classList.add("belir");
    if (gecikme) e.style.setProperty("--gecikme", gecikme + "ms");
    if (belirObs) belirObs.observe(e); else e.classList.add("gorundu");
    return e;
  }

  /* ------------------------------------------------------------------------
     7. A. Açılış
     ------------------------------------------------------------------------ */
  function acilisKur() {
    var k = veri.kimlik || {};
    var yer = $(".acilis-yer");
    if (yer) yer.textContent = k.yer || "";

    var logo = document.getElementById("acilis-logo");
    if (logo) {
      temizle(logo);
      if (k.logo_acik) {
        logo.appendChild(logoImg(k.logo_acik, "acilis-logo-img", adTam(), "180px", function (img) {
          if (img.parentNode) img.parentNode.removeChild(img);
          logo.appendChild(logoYazi());

        }));
      } else {
        logo.appendChild(logoYazi());
      }
    }
    durumGuncelle();
  }

  // Açılış ekranda değilken (ya da sekme gizliyken) animasyonlar durur.
  // Ekran tam açıkken ana ekran görüş dışında olduğundan bu da kendiliğinden olur.
  function acilisIzle() {
    var a = document.getElementById("acilis");
    if (!a) return;
    var gorunur = true;
    function uygula() {
      a.classList.toggle("ekran-disi", !gorunur || document.hidden === true);
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (l) {
        gorunur = l[l.length - 1].isIntersecting;
        uygula();
      }, { threshold: 0 }).observe(a);
    }
    document.addEventListener("visibilitychange", uygula);
  }

  /* ------------------------------------------------------------------------
     8. B. Günün önerisi
     ------------------------------------------------------------------------ */
  function oneriKur() {
    var o = veri.gunun_onerisi;
    var u = o && urunHarita[o.urun_id];

    if (!oneriEl || !u) return;

    temizle(oneriEl);
    var d = el("button", "oneri-kart");
    d.type = "button";
    d.setAttribute("data-urun", u.id);
    d.setAttribute("aria-haspopup", "dialog");

    d.appendChild(gorselYap(u.gorsel, { yuvarlak: true, sinif: "oneri-gorsel", harf: harf(u.ad), sizes: SZ_KUCUK }));
    var m = el("span", "oneri-metin");
    m.appendChild(el("span", "oneri-ust", o.baslik || "Günün önerisi"));
    m.appendChild(el("span", "oneri-ad", u.ad));
    if (o.not) m.appendChild(el("span", "oneri-not", o.not));
    d.appendChild(m);

    if (fiyatVar(u.fiyat)) d.appendChild(fiyatYap(u.fiyat));
    else d.style.gridTemplateColumns = "60px minmax(0, 1fr)";

    oneriEl.appendChild(d);
    oneriEl.hidden = false;
    izle(oneriEl);
  }

  /* ------------------------------------------------------------------------
     9. C. Vitrin
     ------------------------------------------------------------------------ */
  function bolumGorseli(b) {
    if (b.gorsel) return b.gorsel;
    var l = gruplar[b.id] || [];
    for (var i = 0; i < l.length; i++) if (l[i].gorsel) return l[i].gorsel;
    return null;
  }


  // "12 çeşit" (veriden sayılır)
  function cesit(id) {
    return sayi((gruplar[id] || []).length) + " çeşit";
  }

  function vitrinKur(bolumler) {
    var kok = document.getElementById("vitrin");
    if (!kok) return;
    if (!bolumler.length) {
      kok.hidden = true; // boş başlıksız bölüm kalmasın
      return;
    }
    temizle(kok);
    kok.appendChild(bolumBas("vitrin-baslik", "Vitrin"));

    var ul = el("ul", "vitrin-izgara");
    ul.setAttribute("role", "list");
    bolumler.forEach(function (b, i) {
      var li = el("li");
      var d = el("button", "kart");
      d.type = "button";
      d.setAttribute("data-bolum", b.id);
      d.setAttribute("aria-haspopup", "dialog");
      d.setAttribute("aria-label", b.ad + ", " + cesit(b.id));

      var foto = el("span", "kart-foto");
      foto.appendChild(gorselYap(bolumGorseli(b), { sinif: "kart-gorsel", harf: harf(b.ad), sizes: SZ_KART }));
      var cer = el("span", "kart-cerceve");
      cer.setAttribute("aria-hidden", "true");
      foto.appendChild(cer);
      d.appendChild(foto);


      var m = el("span", "kart-metin");
      m.appendChild(el("span", "kart-ad", b.ad));
      m.appendChild(el("span", "kart-sayi", cesit(b.id)));
      d.appendChild(m);

      li.appendChild(d);
      izle(li, (i % 2) * 40);
      ul.appendChild(li);
    });
    kok.appendChild(ul);
  }

  /* ------------------------------------------------------------------------
     10. L. Bölüm ekranı: yongalar ve bölüm sayfaları
     ------------------------------------------------------------------------ */
  function cubukKur(bolumler) {
    var nav = document.getElementById("ekran-yongalar");
    if (!nav || !bolumler.length) return;
    temizle(nav);

    cubukKaydir = el("div", "cubuk-kaydir");
    var ul = el("ul", "cubuk-liste");
    ul.setAttribute("role", "list");
    bolumler.forEach(function (b) {
      var li = el("li");
      var y = el("button", "yonga", b.ad);
      y.type = "button";
      y.setAttribute("data-bolum", b.id);
      yongalar[b.id] = y;
      li.appendChild(y);
      ul.appendChild(li);

    });
    cubukCizgi = el("span", "cubuk-cizgi");
    cubukCizgi.setAttribute("aria-hidden", "true");
    cubukKaydir.appendChild(ul);
    cubukKaydir.appendChild(cubukCizgi);
    nav.appendChild(cubukKaydir);
  }

  function urunSatiri(u, i) {
    var li = el("li", "urun-oge");
    var d = el("button", "urun");
    d.type = "button";
    d.setAttribute("data-urun", u.id);
    d.setAttribute("aria-haspopup", "dialog");

    d.appendChild(gorselYap(u.gorsel, { yuvarlak: true, sinif: "urun-gorsel", harf: harf(u.ad), sizes: SZ_SATIR }));

    var bas = el("span", "urun-bas");
    var et = etiketlerYap(u, "span");
    if (et) bas.appendChild(et);
    bas.appendChild(el("span", "urun-ad", u.ad));
    d.appendChild(bas);

    d.appendChild(fiyatYap(u.fiyat, "urun-fiyat"));
    if (u.aciklama) d.appendChild(el("span", "urun-aciklama", u.aciklama));
    // Listede kalori gösterilmez (sade liste); değerler ürün penceresinde

    li.appendChild(d);
    izle(li, (i % 4) * 40);
    return li;
  }


  function vitrineDonDugmesi() {
    var b = el("button", "metin-baglanti vitrine-don", "Vitrine dön");
    b.type = "button";
    return b;
  }

  function ekranSonu(kok) {
    var k = el("div", "ekran-son");
    k.appendChild(vitrineDonDugmesi());
    kok.appendChild(k);
  }

  function bolumSayfalariKur(bolumler) {
    ekranBolumEl = document.getElementById("ekran-bolum");
    if (!ekranBolumEl || !bolumler.length) return;
    temizle(ekranBolumEl);
    var n = veri.notlar || {};

    bolumler.forEach(function (b, bi) {
      var sec = el("section", "menu-bolum");
      sec.id = "bolum-" + b.id;
      sec.setAttribute("data-bolum", b.id);
      sec.setAttribute("aria-labelledby", "bolum-" + b.id + "-baslik");
      sec.hidden = true;

      // Geniş fotoğraf bandı: altta koyu geçişle ad, kısa açıklama, ürün sayısı
      var bant = el("header", "bolum-bant");
      bant.appendChild(gorselYap(bolumGorseli(b), { sinif: "bolum-bant-gorsel", harf: harf(b.ad), sizes: SZ_GENIS }));
      var perde = el("span", "bolum-bant-perde");
      perde.setAttribute("aria-hidden", "true");
      bant.appendChild(perde);
      var bm = el("div", "bolum-bant-metin");

      var h = el("h2", "menu-bolum-ad", b.ad);
      h.id = "bolum-" + b.id + "-baslik";
      bm.appendChild(h);
      if (b.kisa) bm.appendChild(el("p", "menu-bolum-kisa", b.kisa));
      bm.appendChild(el("p", "menu-bolum-sayi", cesit(b.id)));
      bant.appendChild(bm);
      sec.appendChild(bant);

      // Ürün satırları
      var ornekVar = false;
      var ul = el("ul", "urunler");
      ul.setAttribute("role", "list");
      gruplar[b.id].forEach(function (u, i) {
        if (u.fiyat && u.fiyat.tur === "ornek" && fiyatVar(u.fiyat)) ornekVar = true;
        ul.appendChild(urunSatiri(u, i));
      });
      sec.appendChild(ul);

      // Bölüm sonu: "Sonraki" (son bölümde ilkine döner) + "Vitrine dön"
      var son = el("div", "bolum-son");
      if (bolumler.length > 1) {
        var s = bolumler[(bi + 1) % bolumler.length];
        var d = el("button", "sonraki");
        d.type = "button";
        d.setAttribute("data-bolum", s.id);
        d.setAttribute("aria-label", "Sonraki bölüm: " + s.ad);
        d.appendChild(gorselYap(bolumGorseli(s), { yuvarlak: true, sinif: "sonraki-gorsel", harf: harf(s.ad), sizes: SZ_SATIR }));
        var m = el("span", "sonraki-metin");
        m.appendChild(el("span", "sonraki-ust", "Sonraki"));
        m.appendChild(el("span", "sonraki-ad", s.ad));
        d.appendChild(m);
        d.appendChild(svg("ileri", "ikon sonraki-ok"));

        son.appendChild(d);
      }
      son.appendChild(vitrineDonDugmesi());
      sec.appendChild(son);

      // Notlar: fiyat notu yalnız bu bölümde örnek fiyat varsa
      var notlar = el("div", "menu-notlar");
      if (ornekVar && n.fiyat_notu) notlar.appendChild(el("p", "menu-not", n.fiyat_notu));
      if (n.yasal) notlar.appendChild(el("p", "menu-not menu-not--yasal", n.yasal));
      if (notlar.firstChild) sec.appendChild(notlar);

      ekranBolumEl.appendChild(sec);
      bolumBilgi[b.id] = { sec: sec, ad: b.ad, baslikEl: h };
    });
  }

  /* ------------------------------------------------------------------------
     11. F. Açık mutfak, G. Size özel pasta, H. Ziyaret (ekran sayfaları)
     ------------------------------------------------------------------------ */
  function mutfakKur() {
    var h = veri.hikaye;
    var kok = document.getElementById("mutfak");
    if (!kok || !h) return;
    temizle(kok);
    var ad = h.baslik || "Açık mutfak";

    kok.appendChild(gorselYap((veri.gorseller || {}).mutfak, { sinif: "mutfak-gorsel", harf: harf(ad), sizes: SZ_GENIS, alt: ad }));

    var m = el("div", "mutfak-metin");
    var bas = bolumBas("mutfak-baslik", ad);
    m.appendChild(bas);
    if (h.metin) m.appendChild(izle(el("p", "mutfak-yazi", h.metin)));


    if (h.cumleler && h.cumleler.length) {
      var al = el("div", "alintilar");
      h.cumleler.forEach(function (c, i) {
        var q = el("blockquote", "alinti");
        q.appendChild(el("p", null, c));
        izle(q, i * 80);
        al.appendChild(q);
      });
      m.appendChild(al);
    }

    if (h.adimlar && h.adimlar.length) {
      var ol = el("ol", "adimlar");
      ol.setAttribute("role", "list");
      if (h.adimlar.length !== 4) ol.style.gridTemplateColumns = "repeat(" + h.adimlar.length + ", minmax(0, 1fr))";
      h.adimlar.forEach(function (a) {
        var li = el("li", "adim");
        var n = el("span", "adim-nokta");
        n.setAttribute("aria-hidden", "true");
        li.appendChild(n);
        li.appendChild(el("span", "adim-ad", a));
        ol.appendChild(li);
      });
      m.appendChild(izle(ol));
    }

    kok.appendChild(m);
    ekranSonu(kok);
    SAYFA["mutfak-ekran"] = { tur: "mutfak", el: kok, baslik: ad, baslikEl: bas.firstChild };
  }


  function ozelKur() {
    var o = veri.ozel_pasta;
    var kok = document.getElementById("ozel-pasta");
    if (!kok || !o) return;
    temizle(kok);
    var ad = o.baslik || "Size özel pasta";

    var bas = bolumBas("ozel-baslik", ad);
    kok.appendChild(bas);

    var gorseller = o.gorseller || [];
    if (gorseller.length) {
      var ul = el("ul", "ozel-serit");
      ul.setAttribute("role", "list");
      ul.setAttribute("aria-label", "Örnek tasarımlar");
      ul.tabIndex = 0;
      gorseller.forEach(function (g, i) {
        var li = el("li", "ozel-kart");
        li.appendChild(gorselYap(g, { sinif: "ozel-gorsel", harf: harf((veri.kimlik || {}).ad || "K"), sizes: SZ_OZEL, alt: "Özel pasta örneği " + (i + 1) }));
        var c = el("span", "kart-cerceve");
        c.setAttribute("aria-hidden", "true");
        li.appendChild(c);
        ul.appendChild(li);
      });
      kok.appendChild(ul);
      if (o.not) kok.appendChild(el("p", "ozel-not", o.not));
    }
    if (o.metin) kok.appendChild(el("p", "ozel-metin", o.metin));

    // Düğme: WhatsApp, yoksa Instagram
    var wa = waLink("Merhaba, size özel bir pasta yaptırmak istiyorum.");
    var k = veri.kimlik || {};

    var a = null;
    if (wa) {
      a = disLink(el("a", "dugme dugme--ana dugme--wa"));
      a.href = wa;
      a.appendChild(svg("wa"));
    } else if (k.instagram_url) {
      a = disLink(el("a", "dugme dugme--ana"));
      a.href = k.instagram_url;
      a.appendChild(svg("insta"));
    }
    if (a) {
      a.appendChild(document.createTextNode("Pastanızı birlikte tasarlayalım"));
      var eylem = el("div", "ozel-eylem");
      eylem.appendChild(a);
      kok.appendChild(eylem);
    }
    ekranSonu(kok);
    SAYFA["ozel-ekran"] = { tur: "ozel", el: kok, baslik: ad, baslikEl: bas.firstChild };
  }

  function saatleriCiz() {
    if (!saatUl) return;
    temizle(saatUl);
    var bugun = istanbul().haftaGunu;
    sonHaftaGunu = bugun;
    var liste = (veri.saatler || []).slice().sort(function (a, b) { return a.gun - b.gun; });
    liste.forEach(function (g) {
      if (!g || g.gun < 1 || g.gun > 7) return;
      var bugunMu = Number(g.gun) === bugun;
      var li = el("li", "saat-satir" + (bugunMu ? " saat-satir--bugun" : ""));
      if (bugunMu) li.setAttribute("aria-current", "date");
      var gun = el("span", "saat-gun");

      gun.appendChild(document.createTextNode(GUNLER[g.gun - 1]));
      if (bugunMu) gun.appendChild(el("span", "saat-bugun", "Bugün"));
      li.appendChild(gun);
      li.appendChild(el("span", "saat-aralik", (g.acilis && g.kapanis) ? saatYaz(g.acilis) + " – " + saatYaz(g.kapanis) : "Kapalı"));
      saatUl.appendChild(li);
    });
  }

  function ziyaretKur() {
    var kok = document.getElementById("ziyaret");
    if (!kok) return;
    temizle(kok);
    var k = veri.kimlik || {};

    // temalar.js bu başlığın altına küçük not ekler
    var bas = bolumBas("ziyaret-baslik", "Ziyaret");
    kok.appendChild(bas);

    if (veri.saatler && veri.saatler.length) {
      saatUl = el("ul", "saatler");
      saatUl.setAttribute("role", "list");
      kok.appendChild(saatUl);
      saatleriCiz();
    }

    if (k.adres) kok.appendChild(el("address", "adres", k.adres));
    if (k.telefon) kok.appendChild(el("p", "adres ziyaret-tel", "Tel: " + k.telefon));

    // Üç eşit düğme
    var yolUrl = k.yol_tarifi_url || (k.adres ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(k.adres) : "");
    var ogeler = [];
    if (yolUrl) ogeler.push({ ikon: "yol", ad: "Yol tarifi", href: yolUrl, dis: true });
    if (k.telefon_tel) ogeler.push({ ikon: "ara", ad: "Ara", href: "tel:" + k.telefon_tel, dis: false });

    if (k.instagram_url) ogeler.push({ ikon: "insta", ad: "Instagram", href: k.instagram_url, dis: true });
    if (ogeler.length) {
      var kutu = el("div", "ziyaret-dugmeler");
      if (ogeler.length < 3) kutu.style.gridTemplateColumns = "repeat(" + ogeler.length + ", minmax(0, 1fr))";
      ogeler.forEach(function (o) {
        var a = el("a", "dugme dugme--cizgi dugme--kutu");
        a.href = o.href;
        if (o.dis) disLink(a);
        a.appendChild(svg(o.ikon));
        a.appendChild(el("span", null, o.ad));
        kutu.appendChild(a);
      });
      kok.appendChild(kutu);
    }

    if (sayiMi(k.google_puan)) {
      var kap = el("div", "puan-kap");
      var b = el("button", "puan-dugme");
      b.type = "button";
      b.setAttribute("aria-haspopup", "dialog");
      var y = el("span", "puan-yildiz", "★");
      y.setAttribute("aria-hidden", "true");
      b.appendChild(y);
      b.appendChild(document.createTextNode(sayi(k.google_puan) + (sayiMi(k.yorum_sayisi) ? " · " + sayi(k.yorum_sayisi) + " yorum" : "")));
      kap.appendChild(b);
      kok.appendChild(kap);
    }

    ekranSonu(kok);
    SAYFA["ziyaret-ekran"] = { tur: "ziyaret", el: kok, baslik: "Ziyaret", baslikEl: bas.firstChild };
  }


  function yildizKutusu(sinif) {
    var k = el("span", sinif);
    for (var i = 0; i < 5; i++) k.appendChild(svg("yildiz", false));
    return k;
  }

  function yorumDoldur() {
    var k = veri.kimlik || {};
    var ic = $(".pencere-icerik", yorumEl);
    if (!ic) return;
    temizle(ic);

    var b = el("h2", "pencere-baslik", "Google puanı");
    b.id = "yorum-baslik";
    ic.appendChild(b);
    ic.appendChild(el("p", "puan-buyuk", sayi(k.google_puan)));

    var yl = el("span", "yildizlar");
    yl.setAttribute("role", "img");
    yl.setAttribute("aria-label", "5 üzerinden " + sayi(k.google_puan));
    var oran = Math.max(0, Math.min(5, Number(k.google_puan))) / 5 * 100;
    yl.style.setProperty("--oran", (Math.round(oran * 10) / 10) + "%");
    yl.appendChild(yildizKutusu("yildizlar-bos"));
    yl.appendChild(yildizKutusu("yildizlar-dolu"));
    ic.appendChild(yl);

    if (sayiMi(k.yorum_sayisi)) ic.appendChild(el("p", "puan-alt", "Google'da " + sayi(k.yorum_sayisi) + " yorum"));

    // İki düğme hep eşit büyüklükte ve eşit ağırlıkta
    var dugmeler = [];
    if (k.yorum_yaz_url) dugmeler.push({ ad: "Google'da yorum yap", href: k.yorum_yaz_url });
    var wa = waLink("Merhaba, size bir not bırakmak istiyorum:");

    if (wa) dugmeler.push({ ad: "Bize özel not bırak", href: wa });
    if (dugmeler.length) {
      var kap = el("div", "pencere-dugmeler");
      if (dugmeler.length === 1) kap.style.gridTemplateColumns = "minmax(0, 1fr)";
      dugmeler.forEach(function (d) {
        var a = el("a", "dugme dugme--cizgi dugme--esit", d.ad);
        if (d.href.indexOf("google.") < 0) disLink(a);
        a.href = d.href;
        kap.appendChild(a);
      });
      ic.appendChild(kap);
    }
    if (k.yorumlari_gor_url) {
      var m = el("a", "metin-baglanti", "Yorumları oku");
      m.href = k.yorumlari_gor_url;
      ic.appendChild(m);
    }
  }

  function yorumAc() {
    if (!yorumKaplama) return;
    yorumDoldur();
    yorumKaplama.ac();
  }

  /* ------------------------------------------------------------------------
     12. D. Bizi tanıyın (yalnız sayfası çizilen ekranlar için kart)
     ------------------------------------------------------------------------ */
  function tanitimKur() {
    var kok = document.getElementById("tanitim");
    if (!kok) return;
    temizle(kok);
    var g = veri.gorseller || {}, k = veri.kimlik || {};

    var m = SAYFA["mutfak-ekran"], o = SAYFA["ozel-ekran"], z = SAYFA["ziyaret-ekran"];
    var ogeler = [];
    if (m) ogeler.push({ ekran: "mutfak", ad: m.baslik, kisa: "Ürünlerimiz gözünüzün önünde", gorsel: g.mutfak });
    if (o) ogeler.push({ ekran: "ozel", ad: o.baslik, kisa: "Yazılı, size özel tasarım", gorsel: ((veri.ozel_pasta || {}).gorseller || [])[0] });
    if (z) ogeler.push({ ekran: "ziyaret", ad: z.baslik, kisa: "Saatler, adres, yorumlar", gorsel: g.acilis_aksam || k.logo });
    if (!ogeler.length) return;

    kok.appendChild(bolumBas("tanitim-baslik", "Bizi tanıyın"));
    var ul = el("ul", "tanitim-liste");
    ul.setAttribute("role", "list");
    ogeler.forEach(function (x, i) {
      var li = el("li");
      var d = el("button", "tanitim-kart");
      d.type = "button";
      d.setAttribute("data-ekran", x.ekran);
      d.setAttribute("aria-haspopup", "dialog");
      d.appendChild(gorselYap(x.gorsel, { sinif: "gorsel--yumusak tanitim-gorsel", harf: harf(x.ad), sizes: SZ_KUCUK }));
      var mt = el("span", "tanitim-metin");
      mt.appendChild(el("span", "tanitim-ad", x.ad));
      mt.appendChild(el("span", "tanitim-kisa", x.kisa));
      d.appendChild(mt);
      d.appendChild(svg("ileri", "ikon tanitim-ok"));
      li.appendChild(d);
      izle(li, i * 40);
      ul.appendChild(li);
    });
    kok.appendChild(ul);
    googleKartKur(kok, k);
    kok.hidden = false;
  }

  /* 17.12: ana sayfada görünür Google yorum kartı (oku / yorum yap) */
  function googleKartKur(kok, k) {
    if (!sayiMi(k.google_puan) || !(k.yorum_yaz_url || k.yorumlari_gor_url)) return;
    var NS = "http://www.w3.org/2000/svg";
    function ikon(d, sinif) {
      var s = document.createElementNS(NS, "svg");
      s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
      s.setAttribute("class", sinif);
      d.forEach(function (x) {
        var p = document.createElementNS(NS, "path");
        p.setAttribute("d", x[0]); if (x[1]) p.setAttribute("fill", x[1]);
        s.appendChild(p);
      });
      return s;
    }
    var G = [["M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z", "#4285F4"],
      ["M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z", "#34A853"],
      ["M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14z", "#FBBC05"],
      ["M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 6 12 6z", "#EA4335"]];
    var kart = el("div", "gkart");
    var et = el("p", "gkart-etiket");
    et.appendChild(ikon(G, "gkart-g"));
    et.appendChild(document.createTextNode("Google yorumları"));
    kart.appendChild(et);
    var ust = el("div", "gkart-ust");
    ust.appendChild(el("span", "gkart-puan", sayi(k.google_puan)));
    var sag = el("span", "gkart-sag");
    var yl = el("span", "gkart-yildiz");
    yl.setAttribute("role", "img");
    yl.setAttribute("aria-label", "5 üzerinden " + sayi(k.google_puan));
    var dolu = el("span", "gkart-dolu", "★★★★★");
    dolu.style.width = (Math.max(0, Math.min(5, Number(k.google_puan))) / 5 * 100) + "%";
    yl.appendChild(el("span", "gkart-bos", "★★★★★"));
    yl.appendChild(dolu);
    sag.appendChild(yl);
    sag.appendChild(el("span", "gkart-alt", sayiMi(k.yorum_sayisi) ? sayi(k.yorum_sayisi) + " misafir yorumu" : "Misafir yorumları"));
    ust.appendChild(sag);
    kart.appendChild(ust);
    kart.appendChild(el("p", "gkart-not", "Bizi ziyaret ettiyseniz, bir yorumunuz bize çok şey katar."));
    var dg = el("div", "gkart-dugmeler");
    var GOZ = [["M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"], ["M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"]];
    var KALEM = [["M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"], ["M13.5 6.5l4 4"]];
    [[k.yorumlari_gor_url, "Yorumları oku", "gkart-d gkart-d--ince", GOZ], [k.yorum_yaz_url, "Yorum yap", "gkart-d", KALEM]].forEach(function (x) {
      if (!x[0]) return;
      var a = el("a", x[2]);
      a.href = x[0]; a.rel = "noopener";
      a.appendChild(ikon(x[3], "gkart-ikon"));
      a.appendChild(document.createTextNode(x[1]));
      dg.appendChild(a);
    });
    kart.appendChild(dg);
    izle(kart, 120);
    kok.appendChild(kart);
  }


  /* ------------------------------------------------------------------------
     13. I. Alt bilgi

     ------------------------------------------------------------------------ */
  function altBilgiKur() {
    var kok = document.getElementById("alt-bilgi");
    if (!kok) return;
    temizle(kok);
    var k = veri.kimlik || {};

    var cift = el("span", "logo-cift alt-logo");
    if (k.logo && k.logo_acik) {
      var hata = function () {
        if (!cift.parentNode) return;
        var yz = logoYazi();
        yz.className += " alt-logo";
        cift.parentNode.replaceChild(yz, cift);
      };
      var koyu = logoImg(k.logo, "logo--koyu", adTam(), "84px", hata);
      var acik = logoImg(k.logo_acik, "logo--acik", adTam(), "84px", hata);
      koyu.setAttribute("loading", "lazy");
      acik.setAttribute("loading", "lazy");
      cift.appendChild(koyu);
      cift.appendChild(acik);
      kok.appendChild(cift);
    } else {
      kok.appendChild(logoYazi());
    }

    kok.appendChild(el("p", "alt-ad", adTam() + (k.kurulus ? " · " + k.kurulus + "'dan beri" : "")));
    if (k.instagram_url) {
      var a = disLink(el("a", "alt-insta"));
      a.href = k.instagram_url;
      a.appendChild(svg("insta"));
      a.appendChild(document.createTextNode(k.instagram ? "@" + k.instagram : "Instagram"));

      kok.appendChild(a);
    }
  }

  /* ------------------------------------------------------------------------
     14. J. Önizleme şeridi
     ------------------------------------------------------------------------ */
  function onizlemeKur() {
    var kok = document.getElementById("onizleme");
    if (!kok || /[?&]onizleme=0(&|$)/.test(location.search)) return;
    temizle(kok);

    var ac = el("button", "onizleme-ac", "Önizleme");
    ac.type = "button";
    ac.setAttribute("aria-expanded", "false");
    ac.setAttribute("aria-controls", "onizleme-secenekler");
    ac.appendChild(svg("asagi"));

    var sec = el("div", "onizleme-secenekler");
    sec.id = "onizleme-secenekler";
    sec.setAttribute("role", "group");
    sec.setAttribute("aria-label", "Görünüm önizlemesi");
    sec.hidden = true;

    var dugmeler = {};
    ONIZ_SECENEK.forEach(function (o) {
      var d = el("button", "onizleme-secim", o[1]);
      d.type = "button";
      d.setAttribute("data-onizleme", o[0]);
      d.setAttribute("aria-pressed", "false");
      dugmeler[o[0]] = d;
      sec.appendChild(d);

    });

    // Canlı durumu yansıt: tema varsa tema, yoksa gündüz/akşam
    function isaretle() {
      var t = root.getAttribute("data-tema");
      var simdi = (t && t !== "yok") ? t : root.getAttribute("data-zaman");
      for (var k in dugmeler) {
        if (dugmeler.hasOwnProperty(k)) dugmeler[k].setAttribute("aria-pressed", k === simdi ? "true" : "false");
      }
    }

    ac.addEventListener("click", function () {
      var acik = ac.getAttribute("aria-expanded") === "true";
      ac.setAttribute("aria-expanded", acik ? "false" : "true");
      sec.hidden = acik;
    });

    sec.addEventListener("click", function (e) {
      var d = yakin(e.target, "[data-onizleme]");
      if (!d) return;
      var v = d.getAttribute("data-onizleme");
      depoYaz(ONIZ_ANAHTAR, v);
      if (v === "gunduz" || v === "aksam") {
        temaUygula("yok");
        zamanUygula(v);
      } else {
        zamanUygula(otoZaman());
        temaUygula(v);
      }
      isaretle();
    });


    document.addEventListener("katre:tema", isaretle);
    document.addEventListener("katre:zaman", isaretle);

    kok.appendChild(ac);
    kok.appendChild(sec);
    kok.hidden = false;
    isaretle();
  }

  /* ------------------------------------------------------------------------
     15. Yongalar: etkin bölüm, bakır çizgi, görünür alana kayma
     ------------------------------------------------------------------------ */
  function cizgiKonumla(id, aninda) {
    var y = yongalar[id];
    if (!y || !cubukCizgi) return;
    var pad = 12;
    try { pad = parseFloat(window.getComputedStyle(y).paddingLeft) || 12; } catch (e) {}
    var x = y.offsetLeft + pad;
    var g = Math.max(0, y.offsetWidth - pad * 2);
    if (aninda) cubukCizgi.style.transition = "none";
    cubukCizgi.style.setProperty("--cizgi-x", x + "px");
    cubukCizgi.style.setProperty("--cizgi-g", String(g));
    if (aninda) {
      void cubukCizgi.offsetWidth;
      cubukCizgi.style.transition = "";
    }
  }

  function yongayiGoster(y, aninda) {
    if (!y || !cubukKaydir) return;
    var hedef = y.offsetLeft - (cubukKaydir.clientWidth - y.offsetWidth) / 2;
    hedef = Math.max(0, Math.min(hedef, cubukKaydir.scrollWidth - cubukKaydir.clientWidth));

    try {
      cubukKaydir.scrollTo({ left: hedef, behavior: (aninda || azaltilmis()) ? "auto" : "smooth" });
    } catch (e) {
      cubukKaydir.scrollLeft = hedef;
    }
  }

  function setAktif(id, aninda) {
    if (!id || (id === aktifId && !aninda)) return;
    aktifId = id;
    for (var k in yongalar) {
      if (!yongalar.hasOwnProperty(k)) continue;
      if (k === id) yongalar[k].setAttribute("aria-current", "true");
      else yongalar[k].removeAttribute("aria-current");
    }
    cizgiKonumla(id, aninda);
    yongayiGoster(yongalar[id], aninda);
  }

  // Boyut/yazı tipi değişince çizgi ve etkin yonga yeniden konumlanır
  function cubukOlcuYenile() {
    if (!aktifId || !ekranEl || ekranEl.getAttribute("data-ekran") !== "bolum") return;
    cizgiKonumla(aktifId, true);
    yongayiGoster(yongalar[aktifId], true);
  }

  /* ------------------------------------------------------------------------
     16. K. Ekranlar: açma, kapama, adres, geri tuşu
     ------------------------------------------------------------------------ */
  function ekranSure() { return azaltilmis() ? 160 : 380; }

  function hashAd() {

    var h = String(location.hash || "").replace(/^#/, "");
    try { h = decodeURIComponent(h); } catch (e) {}
    return h;
  }

  // Ad -> ekran tanımı. Kabul: "b-pastalar", "pastalar", "mutfak-ekran", "mutfak" …
  function ekranCoz(ad) {
    ad = String(ad || "").replace(/^#/, "");
    if (KISA.hasOwnProperty(ad)) ad = KISA[ad];
    if (!ad) return null;
    var id = ad.indexOf("b-") === 0 ? ad.slice(2) : ad;
    if (ekranBolumEl && bolumBilgi.hasOwnProperty(id)) {
      var b = bolumBilgi[id];
      return { ad: "b-" + id, tur: "bolum", bolum: id, sayfa: ekranBolumEl, el: b.sec, baslik: b.ad, baslikEl: b.baslikEl };
    }
    if (SAYFA.hasOwnProperty(ad)) {
      var s = SAYFA[ad];
      return { ad: ad, tur: s.tur, bolum: null, sayfa: s.el, el: s.el, baslik: s.baslik, baslikEl: s.baslikEl };
    }
    return null;
  }

  // Adres çubuğundaki ekran (yalnız tam biçim: #b-pastalar, #mutfak-ekran …)
  function hashEkrani() {
    var ad = hashAd();
    var c = ad ? ekranCoz(ad) : null;
    return (c && c.ad === ad) ? c : null;
  }

  // Adresi yazar: yerine=true ise yeni geçmiş kaydı açmaz
  function adresYaz(ad, yerine) {
    if (hashAd() === ad) return true;

    if (yerine) {
      try { history.replaceState(history.state, "", "#" + ad); return true; } catch (e) {}
      try { location.replace("#" + ad); return true; } catch (e2) {}
      return false;
    }
    try { location.hash = ad; } catch (e3) {}
    return hashAd() === ad;
  }

  // Geçmiş kaydı açmadan adresi temizler
  function adresTemizle() {
    if (!location.hash) return;
    try { history.replaceState(history.state, "", String(location.href).split("#")[0]); return; } catch (e) {}
    try { location.replace("#"); } catch (e2) {}
  }

  // Büyük başlık çubuğun altına girince çubukta ad belirir
  function baslikIzle(hedef) {
    if (!ekranEl) return;
    if (baslikObs) baslikObs.disconnect();
    if (!hedef || !kaydirEl || !("IntersectionObserver" in window)) {
      ekranEl.classList.add("ekran--baslik");
      return;
    }
    ekranEl.classList.remove("ekran--baslik");
    if (!baslikObs) {
      baslikObs = new IntersectionObserver(function (l) {
        var g = l[l.length - 1];
        var ust = g.rootBounds ? g.rootBounds.top : 0;
        ekranEl.classList.toggle("ekran--baslik", !g.isIntersecting && g.boundingClientRect.top < ust);
      }, { root: kaydirEl, threshold: 0 });
    }

    baslikObs.observe(hedef);
  }

  // Etkin sayfayı gösterir (ötekiler gizli)
  function sayfaGoster(c, aninda) {
    ekranEl.setAttribute("data-ekran", c.tur);
    for (var i = 0; i < sayfaListesi.length; i++) sayfaListesi[i].hidden = sayfaListesi[i] !== c.sayfa;
    if (c.tur === "bolum") {
      for (var id in bolumBilgi) {
        if (bolumBilgi.hasOwnProperty(id)) bolumBilgi[id].sec.hidden = id !== c.bolum;
      }
      setAktif(c.bolum, aninda);
    }
    if (ekranAdEl) ekranAdEl.textContent = c.baslik || "";
    simdiki = c;
    baslikIzle(c.baslikEl);
  }

  function odakla() {
    if (!ekranAcik || !ekranKutu) return;
    try { ekranKutu.focus({ preventScroll: true }); } catch (e) { try { ekranKutu.focus(); } catch (e2) {} }
    if (ekranEl.scrollLeft) ekranEl.scrollLeft = 0; // eski tarayıcı odakla kaydırdıysa geri al
  }

  // Ekran tam açıldı: ana ekran görünmez ve görüş dışı (açılıştaki hareketler durur)
  function anaGizle() {
    if (ekranAcik && !surukleniyor) root.classList.add("ana-gizli");
  }

  // ana-gizli'yi geçişsiz kaldırır; ana ekran %6 solda hazır bekler
  function anaGoster() {
    if (!anaEl || !root.classList.contains("ana-gizli")) return;

    anaEl.style.transition = "none";
    root.classList.remove("ana-gizli");
    void anaEl.offsetWidth;
    anaEl.style.transition = "";
  }

  function satirIciTemizle() {
    if (ekranKutu) { ekranKutu.style.transform = ""; ekranKutu.style.opacity = ""; }
    if (anaEl) anaEl.style.transform = "";
    if (ekranOrt) ekranOrt.style.opacity = "";
  }

  // Kapalı ekranı açar (aninda: sayfa doğrudan ekran adresiyle açıldı)
  function ekranGoster(c, aninda) {
    clearTimeout(ekranZaman);
    clearTimeout(degisZaman);
    if (aktifKaplama) aktifKaplama.kapat(true, true);
    if (!ekranAcik) oncekiOdak = aninda ? null : document.activeElement;
    if (icerikEl) icerikEl.classList.remove("soluk");
    sayfaGoster(c, true);
    if (kaydirEl) kaydirEl.scrollTop = 0; // her açılışta en üstten

    if (!ekranAcik) {
      ekranAcik = true;
      kaydirmaKilitle();       // ana ekran kaymaz, yeri saklanır
      etkisiz(anaEl, true);
      void ekranKutu.offsetWidth; // kapalı hâl hesaplansın, geçiş başlasın
      root.classList.add("ekran-acik");
      ekranEl.classList.add("acik");
    }

    if (aninda) {

      root.classList.add("ana-gizli");
      odakla();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { root.classList.remove("ekran-ilk"); });
      });
    } else {
      ekranZaman = setTimeout(function () { anaGizle(); odakla(); }, ekranSure() + 60);
    }
    olay("katre:ekran-acildi", { ad: c.ad, el: c.el });
  }

  // Açık ekranı kapatır (adres işine karışmaz)
  function ekranGizle() {
    if (!ekranAcik) return;
    var eski = simdiki;
    ekranAcik = false;
    clearTimeout(ekranZaman);
    clearTimeout(degisZaman);
    sonKapanis = Date.now();
    if (surukleniyor) {
      surukleniyor = false;
      root.classList.remove("ekran-surukleniyor");
      satirIciTemizle();
    }
    anaGoster();
    root.classList.remove("ekran-ilk");
    if (icerikEl) icerikEl.classList.remove("soluk");
    ekranEl.classList.remove("acik");
    root.classList.remove("ekran-acik");
    if (baslikObs) baslikObs.disconnect();

    etkisiz(anaEl, false);

    kaydirmaAc(); // ana ekran tam bıraktığı yerde

    var o = oncekiOdak;
    oncekiOdak = null;
    if (o && o.focus && anaEl && anaEl.contains(o)) {
      try { o.focus({ preventScroll: true }); } catch (e) {}
    } else if (document.activeElement && ekranEl.contains(document.activeElement)) {
      try { document.activeElement.blur(); } catch (e2) {}
    }

    ekranZaman = setTimeout(function () {
      if (!ekranAcik) ekranEl.classList.remove("ekran--baslik");
    }, ekranSure() + 60);
    simdiki = null;
    olay("katre:ekran-kapandi", { ad: eski ? eski.ad : null });
  }

  // Açık ekranın içinde başka sayfaya yumuşak çapraz geçiş
  function ekranDegistir(c) {
    if (!ekranAcik) return;
    if (c.tur === "bolum") setAktif(c.bolum);
    simdiki = c;
    clearTimeout(degisZaman);
    function gec() {
      if (!ekranAcik) return;
      sayfaGoster(c, false);
      if (kaydirEl) kaydirEl.scrollTop = 0;
      if (icerikEl) icerikEl.classList.remove("soluk");
      olay("katre:ekran-acildi", { ad: c.ad, el: c.el, degisim: true });
    }
    if (!icerikEl) { gec(); return; }
    icerikEl.classList.add("soluk");

    degisZaman = setTimeout(gec, 140);
  }

  function kaydirUste() {
    if (!kaydirEl) return;
    try { kaydirEl.scrollTo({ top: 0, behavior: azaltilmis() ? "auto" : "smooth" }); }
    catch (e) { kaydirEl.scrollTop = 0; }
  }

  // Dışa açık: Katre.ekranAc(ad)
  function ekranAc(ad) {
    var c = ekranCoz(ad);
    if (!c || !ekranEl) return false;
    if (ekranAcik) {
      if (!simdiki || c.ad !== simdiki.ad) {
        ekranDegistir(c);
        adresYaz(c.ad, true);
      }
      return true;
    }
    // Önce adres (geçmiş kaydı oluşur, eski kaydın kaydırma yeri doğru saklanır), sonra ekran
    ekranGecmis = adresYaz(c.ad, false);
    ekranGoster(c, false);
    return true;
  }

  // Dışa açık: Katre.ekranKapat(). Kaydı biz açtıysak geri gider, yoksa adresi temizler.
  function ekranKapat() {
    if (!ekranAcik) return;
    if (aktifKaplama) aktifKaplama.kapat(true);
    var c = simdiki;
    if (ekranGecmis && c && hashAd() === c.ad) {

      ekranGecmis = false;
      ekranGizle();
      try { history.back(); } catch (e) { adresTemizle(); }
    } else {
      ekranGecmis = false;
      adresTemizle();
      ekranGizle();
    }
  }

  // Yonga ve "Sonraki": ekran değişmez, adres yerine yazılır (geri tuşu yongada bir geri gitmez)
  function bolumDegistir(id) {
    var c = ekranCoz("b-" + id);
    if (!c || !ekranAcik) return;
    if (simdiki && simdiki.ad === c.ad) { kaydirUste(); return; }
    ekranDegistir(c);
    adresYaz(c.ad, true);
  }

  // hashchange: adres tek doğruluk kaynağı; aynı duruma gelince hiçbir şey yapmaz
  function adresIzle() {
    if (!ekranEl) return;
    var c = hashEkrani();
    if (c) {
      if (!ekranAcik) {
        ekranGecmis = true;
        ekranGoster(c, false);
      } else if (!simdiki || simdiki.ad !== c.ad) {
        ekranDegistir(c);
      }
    } else if (ekranAcik) {
      ekranGecmis = false;

      ekranGizle();
    }
  }

  /* ------------------------------------------------------------------------
     17. Sol kenardan parmakla sağa çekerek geri dönme (yalnız dokunmatik)
     ------------------------------------------------------------------------ */
  function suruklemeBasla() {
    surukleniyor = true;
    anaGoster();
    root.classList.add("ekran-surukleniyor");
  }

  function suruklemeTasi(oran) {
    if (!surukleniyor) return;
    var p = Math.max(0, Math.min(1, oran));
    if (azaltilmis()) {
      // Azaltılmış harekette yalnız opaklıkla izler
      ekranKutu.style.opacity = String(1 - p * 0.85);
    } else {
      ekranKutu.style.transform = "translate3d(" + (p * 100).toFixed(2) + "%,0,0)";
      if (anaEl) anaEl.style.transform = "translate3d(" + (-6 * (1 - p)).toFixed(2) + "%,0,0)";
    }
    if (ekranOrt) ekranOrt.style.opacity = String(1 - p);
  }

  function suruklemeBitir(kapat) {
    if (!surukleniyor) return;
    surukleniyor = false;
    // Sınıf kalkar ve satır içi değerler silinir: geçiş bulunduğu yerden sürer
    root.classList.remove("ekran-surukleniyor");
    satirIciTemizle();

    if (kapat) {
      ekranKapat();
    } else {
      clearTimeout(ekranZaman);
      ekranZaman = setTimeout(anaGizle, ekranSure() + 60);
    }
  }

  function kenarCekmeKur() {
    if (!ekranKutu || !("ontouchstart" in window)) return;
    var s = null;

    ekranKutu.addEventListener("touchstart", function (e) {
      s = null;
      if (!ekranAcik || aktifKaplama || surukleniyor || e.touches.length !== 1) return;
      var t = e.touches[0];
      var r = ekranKutu.getBoundingClientRect();
      if (t.clientX - r.left > KENAR_ALAN) return;
      s = { x0: t.clientX, y0: t.clientY, g: r.width || 1, karar: false, dx: 0 };
    }, { passive: true });

    ekranKutu.addEventListener("touchmove", function (e) {
      if (!s) return;
      if (!ekranAcik || (s.karar && !surukleniyor)) { s = null; return; }
      var t = e.touches[0];
      var dx = t.clientX - s.x0, dy = t.clientY - s.y0;
      if (!s.karar) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        // Yalnız yatay hareket dikeyin 1,5 katından büyükse başlar; yoksa kaydırma sürer
        if (dx > 0 && dx > Math.abs(dy) * 1.5) {
          s.karar = true;
          suruklemeBasla();

        } else {
          s = null;
          return;
        }
      }
      if (e.cancelable) e.preventDefault();
      s.dx = Math.max(0, dx);
      suruklemeTasi(s.dx / s.g);
    }, { passive: false });

    function son(iptal) {
      if (!s) return;
      var karar = s.karar, oran = s.dx / s.g;
      s = null;
      if (karar) suruklemeBitir(!iptal && oran > KAPAT_ORAN);
    }
    ekranKutu.addEventListener("touchend", function () { son(false); }, { passive: true });
    ekranKutu.addEventListener("touchcancel", function () { son(true); }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     18. Kaplama (panel + pencere için ortak): kilit, odak, geri tuşu, Esc
     ------------------------------------------------------------------------ */
  var aktifKaplama = null, kilitSayac = 0, kilitY = 0, beklenenGeri = 0;

  function sureMs() { return azaltilmis() ? 320 : 500; }

  // Sayfa kaydırmasını kilitler (ekran ve panel ortak sayaçla kullanır)
  function kaydirmaKilitle() {
    if (kilitSayac++ > 0) return;
    kilitY = window.pageYOffset || document.documentElement.scrollTop || 0;
    root.classList.add("kaydirma-kilit");

    root.style.overflowY = "scroll"; // masaüstünde kaydırma çubuğu yer değiştirmesin
    var b = document.body.style;
    b.position = "fixed";
    b.top = (-kilitY) + "px";
    b.left = "0";
    b.right = "0";
    b.width = "100%";
  }

  function kaydirmaAc() {
    if (kilitSayac === 0) return;
    if (--kilitSayac > 0) return;
    var b = document.body.style;
    b.position = "";
    b.top = "";
    b.left = "";
    b.right = "";
    b.width = "";
    root.style.overflowY = "";
    root.classList.remove("kaydirma-kilit");
    window.scrollTo(0, kilitY);
  }

  function kaplamaKur(kok, kutu, sec) {
    sec = sec || {};
    var k = { kok: kok, kutu: kutu, acik: false, gecmis: false, zaman: 0, onceki: null };

    k.ac = function () {
      if (aktifKaplama && aktifKaplama !== k) aktifKaplama.kapat(true, true);
      clearTimeout(k.zaman);
      if (!k.acik) {
        k.onceki = document.activeElement;

        kaydirmaKilitle();
        etkisiz(sutunEl, true); // ana ekran ve ekran birlikte
        try {
          history.pushState({ katre: 1 }, "");
          k.gecmis = true;
        } catch (e) { k.gecmis = false; } // iframe/artifact içinde sessizce devre dışı
        aktifKaplama = k;
        k.acik = true;
      }
      kok.hidden = false;
      void kok.offsetWidth; // [hidden] kalktı, geçiş başlayabilsin
      requestAnimationFrame(function () {
        if (!k.acik) return;
        kok.classList.add("acik");
        try { kutu.focus({ preventScroll: true }); } catch (e) { kutu.focus(); }
        if (sec.acildi) sec.acildi();
      });
    };

    k.kapat = function (aninda, geriGelme) {
      if (!k.acik) return;
      k.acik = false;
      if (aktifKaplama === k) aktifKaplama = null;
      kok.classList.remove("acik");
      if (sec.kapaniyor) sec.kapaniyor();
      clearTimeout(k.zaman);
      k.zaman = setTimeout(function () { if (!k.acik) kok.hidden = true; }, aninda ? 0 : sureMs());
      etkisiz(sutunEl, false);
      kaydirmaAc();
      var o = k.onceki;
      k.onceki = null;
      if (o && o.focus) { try { o.focus({ preventScroll: true }); } catch (e) {} }

      if (k.gecmis) {
        k.gecmis = false;
        if (!geriGelme) {
          beklenenGeri++;
          try { history.back(); } catch (e2) { beklenenGeri--; }
        }
      }
    };

    // Arka plan ve X düğmesi
    kok.addEventListener("click", function (e) {
      if (yakin(e.target, "[data-kapat], .kapat-dugme")) k.kapat();
    });
    return k;
  }

  function odakTuzagi(e, k) {
    var liste = k.kutu.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
    var f = [];
    for (var i = 0; i < liste.length; i++) if (liste[i].getClientRects().length) f.push(liste[i]);
    if (!f.length) { e.preventDefault(); k.kutu.focus(); return; }
    var ilk = f[0], son = f[f.length - 1], a = document.activeElement;
    if (!k.kutu.contains(a) || a === k.kutu) {
      e.preventDefault();
      (e.shiftKey ? son : ilk).focus();
    } else if (e.shiftKey && a === ilk) {
      e.preventDefault();
      son.focus();
    } else if (!e.shiftKey && a === son) {
      e.preventDefault();
      ilk.focus();
    }

  }

  function kaplamaOlaylari() {
    document.addEventListener("keydown", function (e) {
      var esc = e.key === "Escape" || e.key === "Esc" || e.keyCode === 27;
      var tab = e.key === "Tab" || e.keyCode === 9;
      if (!esc && !tab) return;
      var k = aktifKaplama;
      if (k) {
        if (esc) { e.preventDefault(); k.kapat(); }
        else odakTuzagi(e, k);
        return;
      }
      if (root.classList.contains("kagit-acik") || root.classList.contains("liste-acik")) return; // kâğıt menü ve Listem kendileri yönetir
      if (ekranAcik && ekranKutu) {
        if (esc) { e.preventDefault(); ekranKapat(); }
        else odakTuzagi(e, { kutu: ekranKutu });
      }
    });

    // Telefonun geri tuşu: panel açıkken önce paneli kapatır
    window.addEventListener("popstate", function () {
      if (beklenenGeri > 0) { beklenenGeri--; return; }
      if (aktifKaplama) {
        var st = null;
        try { st = history.state; } catch (e) {}
        if (st && st.katre === 1) return; // hâlâ panelin kaydındayız
        aktifKaplama.gecmis = false;
        aktifKaplama.kapat(false, true);
      }
    });


    // Ekranlar adrese göre açılır/kapanır
    window.addEventListener("hashchange", function () {
      guvenli("adres", adresIzle);
    });
  }

  /* ------------------------------------------------------------------------
     19. E. Ürün paneli: içerik
     ------------------------------------------------------------------------ */
  function besinKutusu(u) {
    var b = u.besin;
    var yok = function () {
      return el("p", "besin-yok", "Besin değerleri işletmenin tarifiyle eklenecek.");
    };
    if (!b) return yok();

    var ogeler = [["Enerji", b.kcal, "kcal"], ["Yağ", b.yag, "g"], ["Şeker", b.seker, "g"], ["Protein", b.protein, "g"]]
      .filter(function (o) { return sayiMi(o[1]); });
    if (!ogeler.length) return yok();

    var s = el("section", "besin");
    s.setAttribute("aria-labelledby", "besin-baslik");
    var ust = el("div", "besin-ust");
    var h = el("h3", "besin-baslik", "Besin değerleri");
    h.id = "besin-baslik";
    ust.appendChild(h);
    if (b.porsiyon) ust.appendChild(el("p", "besin-porsiyon", b.porsiyon));
    s.appendChild(ust);

    var dl = el("dl", "besin-izgara");
    if (ogeler.length < 4) dl.style.gridTemplateColumns = "repeat(" + ogeler.length + ", minmax(0, 1fr))";
    ogeler.forEach(function (o) {

      var oge = el("div", "besin-oge");
      oge.appendChild(el("dt", null, o[0]));
      var dd = el("dd");
      dd.appendChild(document.createTextNode(sayi(o[1])));
      dd.appendChild(el("span", "besin-birim", o[2]));
      oge.appendChild(dd);
      dl.appendChild(oge);
    });
    s.appendChild(dl);
    if (b.kaynak) s.appendChild(el("p", "besin-kaynak", b.kaynak));
    return s;
  }

  function panelDoldur(u) {
    var ic = $(".panel-icerik", panelEl);
    var alt = $(".panel-alt", panelEl);
    temizle(ic);
    temizle(alt);

    var gk = el("div", "panel-gorsel-kap");
    gk.appendChild(gorselYap(u.gorsel, { sinif: "panel-gorsel", harf: harf(u.ad), sizes: SZ_PANEL, alt: u.ad }));
    ic.appendChild(gk);
    suGorselKap = gk;

    var gv = el("div", "panel-govde");
    var et = etiketlerYap(u, "div");
    if (et) gv.appendChild(et);
    var ad = el("h2", "panel-ad", u.ad);
    ad.id = "panel-baslik";
    gv.appendChild(ad);
    if (u.aciklama) gv.appendChild(el("p", "panel-aciklama", u.aciklama));
    gv.appendChild(fiyatYap(u.fiyat, "fiyat--satir fiyat--buyuk panel-fiyat"));

    gv.appendChild(besinKutusu(u));

    if (u.alerjen && u.alerjen.length) {
      var p = el("p", "alerjen");
      p.appendChild(el("span", "alerjen-baslik", "Alerjenler:"));
      p.appendChild(document.createTextNode(" " + u.alerjen.join(", ")));
      gv.appendChild(p);
    } else {
      gv.appendChild(el("p", "alerjen alerjen--yok", "Alerjen bilgisi için bize sorun"));
    }
    ic.appendChild(gv);
    ic.scrollTop = 0;

    var wa = waLink("Merhaba, menüde gördüm: " + u.ad + " hakkında bilgi alabilir miyim?");
    if (wa) {
      var a = disLink(el("a", "dugme dugme--ana dugme--tam dugme--wa"));
      a.href = wa;
      a.appendChild(svg("wa"));
      a.appendChild(document.createTextNode("WhatsApp'tan sor"));
      alt.appendChild(a);
    }
  }

  function panelAc(urunId) {
    var u = urunHarita[urunId];
    if (!u || !panelKaplama) return;
    suUrun = u;
    panelDoldur(u);
    panelKaplama.ac();
  }

  function panelKapat() {

    if (panelKaplama) panelKaplama.kapat();
  }

  /* ------------------------------------------------------------------------
     20. E. Panel: aşağı sürükleyerek kapatma
     ------------------------------------------------------------------------ */
  function surukleKur(k) {
    var kutu = k.kutu;
    var ort = $(".panel-ort", panelEl);
    var tut = $(".panel-tutamac", kutu);
    var ic = $(".panel-icerik", kutu);
    var s = null; // etkin sürükleme

    function basla(y) {
      if (s) return false;
      kutu.style.transition = "";
      s = { y0: y, dy: 0, h: kutu.offsetHeight || 1, o: [{ y: y, t: performance.now() }] };
      kutu.classList.add("surukleniyor");
      if (ort) ort.style.transition = "none";
      return true;
    }

    function tasi(y) {
      if (!s) return;
      var t = performance.now();
      s.dy = Math.max(0, y - s.y0);
      s.o.push({ y: y, t: t });
      while (s.o.length > 2 && t - s.o[0].t > 100) s.o.shift();
      kutu.style.transform = "translateY(" + s.dy + "px)";
      if (ort) ort.style.opacity = String(1 - Math.min(1, s.dy / s.h) * 0.85);
    }


    function bitir(iptal) {
      if (!s) return;
      var dy = s.dy, ilk = s.o[0], son = s.o[s.o.length - 1];
      var sure = son.t - ilk.t;
      var hiz = sure > 8 ? (son.y - ilk.y) / sure : 0; // px/ms
      s = null;
      kutu.classList.remove("surukleniyor");
      if (ort) { ort.style.transition = ""; ort.style.opacity = ""; }
      if (!iptal && (dy > 90 || (hiz > 0.6 && dy > 12))) {
        kutu.style.transform = "";
        k.kapat();
      } else {
        // Yay gibi geri otur
        kutu.style.transition = "transform 420ms cubic-bezier(.22,1,.36,1)";
        kutu.style.transform = "";
        setTimeout(function () { kutu.style.transition = ""; }, 460);
      }
    }

    // Tutamaç: dokunma ve fare (touch-action: none CSS'te)
    if (tut) {
      tut.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        if (basla(e.clientY)) { try { tut.setPointerCapture(e.pointerId); } catch (x) {} }
      });
      tut.addEventListener("pointermove", function (e) { if (s) tasi(e.clientY); });
      tut.addEventListener("pointerup", function () { bitir(false); });
      tut.addEventListener("pointercancel", function () { bitir(true); });
      tut.addEventListener("lostpointercapture", function () { bitir(false); });
    }

    // İçerik en üstteyken aşağı çekme de paneli sürükler

    if (ic) {
      var ty = 0, aday = false, suruyor = false;
      ic.addEventListener("touchstart", function (e) {
        if (s || e.touches.length !== 1) { aday = false; return; }
        ty = e.touches[0].clientY;
        aday = ic.scrollTop <= 0;
        suruyor = false;
      }, { passive: true });
      ic.addEventListener("touchmove", function (e) {
        if (!aday && !suruyor) return;
        var y = e.touches[0].clientY;
        if (!suruyor) {
          if (ic.scrollTop > 0 || y - ty < -4) { aday = false; return; }
          if (y - ty > 8) {
            if (!basla(y)) { aday = false; return; }
            suruyor = true;
          } else {
            return;
          }
        }
        if (e.cancelable) e.preventDefault();
        tasi(y);
      }, { passive: false });
      var son = function (iptal) {
        if (suruyor) { suruyor = false; aday = false; bitir(iptal); }
        aday = false;
      };
      ic.addEventListener("touchend", function () { son(false); }, { passive: true });
      ic.addEventListener("touchcancel", function () { son(true); }, { passive: true });
    }
  }


  function panelKur() {
    panelEl = document.getElementById("panel");
    yorumEl = document.getElementById("yorum-pencere");
    if (panelEl) {
      panelKutu = $(".panel-kutu", panelEl);
      panelKaplama = kaplamaKur(panelEl, panelKutu, {
        acildi: function () {
          if (suUrun) olay("katre:panel-acildi", { urun: suUrun, gorselEl: suGorselKap });
        },
        kapaniyor: function () {
          olay("katre:panel-kapandi", { urun: suUrun });
        }
      });
      surukleKur(panelKaplama);
    }
    if (yorumEl) {
      yorumKutu = $(".pencere-kutu", yorumEl);
      yorumKaplama = kaplamaKur(yorumEl, yorumKutu, {});
    }
  }

  /* ------------------------------------------------------------------------
     21. Dokunma olayları (tek yerden: ana ekran + ekranlar)
     ------------------------------------------------------------------------ */
  function kaydirTo(hedef) {
    var davranis = azaltilmis() ? "auto" : "smooth";
    try {
      hedef.scrollIntoView({ behavior: davranis, block: "start" });
    } catch (e) {
      window.scrollTo(0, hedef.getBoundingClientRect().top + (window.pageYOffset || 0));
    }
  }


  function gitHedef(id) {
    // "Menüyü gör": doğrudan vitrinin başına (Kâğıt menü düğmesi + bölüm kartları görünür)
    var h = document.getElementById(id);
    if (!h) return;
    var se = document.scrollingElement || document.documentElement;
    var bas = window.pageYOffset || se.scrollTop || 0;
    var hedef = Math.max(0, h.getBoundingClientRect().top + bas - 12);
    if (azaltilmis()) { window.scrollTo(0, hedef); se.scrollTop = hedef; return; }
    var t0 = 0, sure = 700, fark = hedef - bas;
    function adim(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / sure);
      var e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      var y = bas + fark * e;
      window.scrollTo(0, y); se.scrollTop = y;
      if (p < 1) requestAnimationFrame(adim);
    }
    requestAnimationFrame(adim);
  }

  // Karta kısa basılma, sonra iş
  function basKisa(e, sonra) {
    if (basiliyor) return;
    basiliyor = true;
    e.classList.add("basiliyor");
    setTimeout(function () {
      e.classList.remove("basiliyor");
      basiliyor = false;
      sonra();
    }, BASILMA);
  }

  function dokunmaKur() {
    if (!sutunEl) return;
    sutunEl.addEventListener("click", function (e) {
      var t = e.target;

      var g = yakin(t, "[data-git]");
      if (g) { gitHedef(g.getAttribute("data-git")); return; }

      var u = yakin(t, "[data-urun]");
      if (u) { panelAc(u.getAttribute("data-urun")); return; }

      if (yakin(t, ".ekran-geri, .vitrine-don")) { ekranKapat(); return; }


      var y = yakin(t, ".yonga");
      if (y) { bolumDegistir(y.getAttribute("data-bolum")); return; }

      var s = yakin(t, ".sonraki");
      if (s) {
        basKisa(s, function () { bolumDegistir(s.getAttribute("data-bolum")); });
        return;
      }

      var kart = yakin(t, ".kart");
      if (kart) {
        if (Date.now() - sonKapanis < 350) return; // kapanış sürerken çift açılmasın
        basKisa(kart, function () { ekranAc("b-" + kart.getAttribute("data-bolum")); });
        return;
      }

      var tk = yakin(t, ".tanitim-kart");
      if (tk) {
        if (Date.now() - sonKapanis < 350) return;
        basKisa(tk, function () { ekranAc(tk.getAttribute("data-ekran")); });
        return;
      }

      if (yakin(t, ".puan-dugme")) yorumAc();
    });
  }

  /* ------------------------------------------------------------------------
     22. Dakikalık kontrol
     ------------------------------------------------------------------------ */
  function tik() {
    guvenli("durum", durumGuncelle);

    guvenli("saatler", function () {
      if (saatUl && istanbul().haftaGunu !== sonHaftaGunu) saatleriCiz();
    });
    guvenli("zaman", function () {
      var oto = otoZaman();
      if (oto === sonOto) return;
      sonOto = oto;
      var o = onizlemeDegeri();
      if (o !== "gunduz" && o !== "aksam") zamanUygula(oto);
    });
  }

  /* ------------------------------------------------------------------------
     23. Başlatma
     ------------------------------------------------------------------------ */
  function hazirBildir() {
    if (hazirBildirildi || !cizildi || !domHazir) return;
    hazirBildirildi = true;
    Katre.hazir = true;
    olay("katre:hazir", { veri: veri });
  }

  // Ekran adresiyle açılış hazırlığını geri alır (ana ekran görünür)
  function ekranIlkIptal() {
    root.classList.remove("ekran-ilk");
    root.classList.remove("ana-gizli");
  }

  function basla() {
    sutunEl = document.getElementById("sutun");
    anaEl = document.getElementById("ana");
    oneriEl = document.getElementById("oneri");

    ekranEl = document.getElementById("ekran");
    if (ekranEl) {
      ekranKutu = $(".ekran-kutu", ekranEl);
      ekranOrt = $(".ekran-ort", ekranEl);
    }
    if (!ekranKutu) ekranEl = null; // iskelet yoksa ekran özellikleri sessizce kapalı
    ekranAdEl = document.getElementById("ekran-ad");
    kaydirEl = document.getElementById("ekran-kaydir");
    icerikEl = document.getElementById("ekran-icerik");

    // Geri/ileri giderken tarayıcı kendi kaydırmasın; yeri biz geri koyarız
    try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}

    // Gündüz/akşam ve tema: önizleme seçimi varsa o, yoksa saate göre
    var oz = onizlemeDegeri();
    sonOto = otoZaman();
    zamanUygula((oz === "gunduz" || oz === "aksam") ? oz : sonOto);
    if (oz && oz !== "gunduz" && oz !== "aksam") temaUygula(oz);
    else if (oz) temaUygula("yok");

    if (!veri) {
      ekranIlkIptal();
      var v = document.getElementById("vitrin");
      if (v) {
        temizle(v);
        var n = el("div", "menu-notlar");
        n.appendChild(el("p", "menu-not", "Menü şu an yüklenemedi. Lütfen sayfayı yenileyin."));
        v.appendChild(n);
      }
      cizildi = true;
      hazirBildir();
      return;

    }

    belirKur();

    // Ürün ve bölüm verisi
    var urunler = veri.urunler || [];
    urunler.forEach(function (u) {
      if (!u || !u.id) return;
      urunHarita[u.id] = u;
      (gruplar[u.bolum] = gruplar[u.bolum] || []).push(u);
    });
    // Ürünü olmayan bölüm çizilmez
    var bolumler = (veri.bolumler || []).filter(function (b) {
      return b && b.id && gruplar[b.id] && gruplar[b.id].length;
    });
    bolumSirasi = bolumler.map(function (b) { return b.id; });

    guvenli("açılış", acilisKur);
    guvenli("günün önerisi", oneriKur);
    guvenli("vitrin", function () { vitrinKur(bolumler); });
    guvenli("yongalar", function () { cubukKur(bolumler); });
    guvenli("bölüm ekranları", function () { bolumSayfalariKur(bolumler); });
    guvenli("mutfak", mutfakKur);
    guvenli("özel pasta", ozelKur);
    guvenli("ziyaret", ziyaretKur);
    guvenli("bizi tanıyın", tanitimKur);
    guvenli("alt bilgi", altBilgiKur);
    guvenli("önizleme", onizlemeKur);
    guvenli("panel", panelKur);
    guvenli("olaylar", function () { kaplamaOlaylari(); dokunmaKur(); kenarCekmeKur(); });
    guvenli("gözlemciler", acilisIzle);


    // Ekran sayfaları listesi (yalnız biri görünür)
    ["ekran-bolum", "mutfak", "ozel-pasta", "ziyaret"].forEach(function (id) {
      var s = document.getElementById(id);
      if (s) sayfaListesi.push(s);
    });

    // Yonga ölçüsü: boyut ve yazı tipi değişince yenile
    guvenli("yonga ölçüsü", function () {
      var t = 0;
      window.addEventListener("resize", function () {
        clearTimeout(t);
        t = setTimeout(cubukOlcuYenile, 150);
      });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(cubukOlcuYenile);
    });

    // Sayfa doğrudan ekran adresiyle açıldıysa ekran açık başlar (damla oynamaz)
    try {
      var ilk = ekranEl ? hashEkrani() : null;
      if (ilk) {
        ekranGecmis = false; // bu kaydı biz açmadık: "‹ Vitrin" adresi temizler
        ekranGoster(ilk, true);
      } else {
        ekranIlkIptal();
        // Tanınmayan ekran adresi (ör. #b-yok) adres çubuğunda kalmasın
        if (/^#(b-|mutfak-ekran|ozel-ekran|ziyaret-ekran)/.test(location.hash || "")) adresTemizle();
      }
    } catch (hata) {
      ekranIlkIptal();
      if (window.console && console.warn) console.warn("[Katre] ilk ekran açılamadı:", hata);
    }


    // Dakikada bir kontrol; sekme geri gelince hemen
    setInterval(tik, 60000);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) tik();
    });

    cizildi = true;
    hazirBildir();
  }

  /* ------------------------------------------------------------------------
     24. window.Katre sözleşmesi
     ------------------------------------------------------------------------ */
  Katre.veri = veri;
  Katre.hazir = false;
  Katre.temaUygula = temaUygula;
  Katre.zamanUygula = zamanUygula;
  Katre.panelAc = panelAc;
  Katre.panelKapat = panelKapat;
  Katre.ekranAc = ekranAc;         // "b-pastalar" | "pastalar" | "mutfak-ekran" | "mutfak" …
  Katre.ekranKapat = ekranKapat;
  Katre.olay = olay;
  Katre.onizleme = onizlemeDegeri; // seçili önizleme (yoksa null); temalar.js otomatik açılışta bakar

  // "katre:hazir", tüm defer betikleri çalıştıktan sonra (DOMContentLoaded) yollanır
  if (!domHazir) {
    document.addEventListener("DOMContentLoaded", function () { domHazir = true; hazirBildir(); });
    window.addEventListener("load", function () { domHazir = true; hazirBildir(); });
  }

  try {
    basla();

  } catch (hata) {
    if (window.console && console.error) console.error("[Katre] başlatma hatası:", hata);
    ekranIlkIptal();
    cizildi = true;
    hazirBildir();
  }
})();
