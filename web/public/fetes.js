/*
 * Habillage des fêtes de fin d'année · ELEDJI (eledji.com, ToBe, LUMI, Gestion)
 * Actif du 9 décembre 2026 au 12 janvier 2027 inclus, puis s'éteint tout seul.
 * Aucune dépendance. Ne capte aucun clic (sauf le petit message de vœux), respecte
 * « réduire les animations », se met en pause quand l'onglet est caché.
 *
 * <script src="/fetes.js" defer
 *   data-logos="sélecteur CSS des logos"      (bonnet + lueur dorée)
 *   data-titre="Joyeuses fêtes !" data-message="…" data-lien="/fetes" data-libelle="Voir"
 *   data-bas-mobile="90" data-flocons="28"></script>
 *
 * Aperçu hors période : ?fetes=1 · couper : ?fetes=0
 */
(function () {
  "use strict";
  var DEBUT = Date.UTC(2026, 11, 9), FIN = Date.UTC(2027, 0, 13); // fin exclue : 13/01 00:00 (Lomé = UTC)
  var script = document.currentScript || document.querySelector('script[src*="fetes.js"]');
  var d = (script && script.dataset) || {};
  var force = /[?&]fetes=1\b/.test(location.search), coupe = /[?&]fetes=0\b/.test(location.search);
  var maintenant = Date.now();
  if (coupe || (!force && (maintenant < DEBUT || maintenant >= FIN))) return;
  if (window.__eledjiFetes) return;
  window.__eledjiFetes = true;

  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var reduit = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var calme = reduit || ls.get("eledji-fetes-calme") === "1";
  var OR = "#C89038", OR_CLAIR = "#F3D58A", ROUGE = "#C62828", VERT = "#1B7A46";

  var css = document.createElement("style");
  css.id = "eledji-fetes-css";
  css.textContent = [
    "@keyframes efClignote{0%,100%{opacity:1;filter:brightness(1.15)}50%{opacity:.45;filter:brightness(.8)}}",
    "@keyframes efLueur{0%,100%{filter:drop-shadow(0 0 0 rgba(243,213,138,0))}50%{filter:drop-shadow(0 0 7px rgba(243,213,138,.85))}}",
    "@keyframes efBonnet{0%,100%{transform:rotate(-18deg)}50%{transform:rotate(-10deg)}}",
    "@keyframes efEntree{from{opacity:0;transform:translateY(16px) scale(.98)}to{opacity:1;transform:none}}",
    ".ef-guirlande{position:fixed;left:0;right:0;top:env(safe-area-inset-top,0);height:18px;z-index:2147483000;pointer-events:none;display:flex;justify-content:space-around;overflow:hidden}",
    ".ef-guirlande:before{content:'';position:absolute;left:-2%;right:-2%;top:-10px;height:16px;border-bottom:1.5px solid rgba(120,86,30,.55);border-radius:0 0 50% 50%/0 0 100% 100%}",
    ".ef-ampoule{position:relative;width:7px;height:11px;margin-top:4px;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;box-shadow:0 0 8px currentColor;background:currentColor}",
    ".ef-ampoule:before{content:'';position:absolute;left:1px;top:-3px;width:5px;height:4px;border-radius:1px;background:#6b5a3a}",
    ".ef-anim .ef-ampoule{animation:efClignote 1.6s ease-in-out infinite}",
    ".ef-neige{position:fixed;inset:0;z-index:2147482999;pointer-events:none}",
    ".ef-logo{animation:efLueur 3.2s ease-in-out infinite}",
    ".ef-bonnet{position:absolute;pointer-events:none;z-index:5;transform:rotate(-18deg);transform-origin:70% 90%}",
    ".ef-anim .ef-bonnet,.ef-bonnet.ef-bouge{animation:efBonnet 3s ease-in-out infinite}",
    ".ef-voeux{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:2147483001;max-width:340px;width:calc(100% - 32px);box-sizing:border-box;padding:16px 16px 14px;border-radius:18px;color:#fff;font:14px/1.45 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;background:radial-gradient(120% 140% at 0% 0%,#1f5c3c 0%,#0e2a1c 55%,#1a0d0d 100%);border:1px solid rgba(243,213,138,.55);box-shadow:0 18px 40px -12px rgba(0,0,0,.55);animation:efEntree .45s ease-out both}",
    ".ef-voeux b{display:block;font-size:16px;color:" + OR_CLAIR + ";margin:0 22px 4px 0}",
    ".ef-voeux p{margin:0;color:rgba(255,255,255,.88)}",
    ".ef-voeux .ef-actions{display:flex;gap:12px;align-items:center;margin-top:10px;flex-wrap:wrap}",
    ".ef-voeux a{color:#1a0d0d;background:linear-gradient(135deg," + OR_CLAIR + "," + OR + ");padding:7px 14px;border-radius:999px;font-weight:700;text-decoration:none;font-size:13px}",
    ".ef-voeux button{all:unset;cursor:pointer;color:rgba(255,255,255,.7);font-size:12px;text-decoration:underline}",
    ".ef-voeux .ef-fermer{position:absolute;top:8px;right:10px;font-size:20px;line-height:1;text-decoration:none;color:rgba(255,255,255,.75);padding:4px}",
    "@media (max-width:1023px){.ef-voeux{bottom:calc(" + (parseInt(d.basMobile, 10) || 16) + "px + env(safe-area-inset-bottom,0px))}}",
    "@media print{.ef-guirlande,.ef-neige,.ef-voeux,.ef-bonnet{display:none!important}}",
  ].join("\n");
  document.head.appendChild(css);

  // On attend que la page soit chargée et que React/Next.js ait fini d'hydrater :
  // rien n'est ajouté dans la page avant, pour ne jamais perturber l'affichage.
  function pret(f) {
    function go() { setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2000 }); else f(); }, 1200); }
    if (document.readyState === "complete") go(); else addEventListener("load", go);
  }

  pret(function () {
    if (!calme) document.documentElement.classList.add("ef-anim");

    /* ── Guirlande lumineuse en haut de l'écran ── */
    var g = document.createElement("div");
    g.className = "ef-guirlande";
    g.setAttribute("aria-hidden", "true");
    var couleurs = [ROUGE, OR_CLAIR, VERT, "#ffffff", OR];
    function guirlande() {
      var n = Math.max(8, Math.min(48, Math.round(innerWidth / 38)));
      if (g.childElementCount === n) return;
      g.innerHTML = "";
      for (var i = 0; i < n; i++) {
        var a = document.createElement("span");
        a.className = "ef-ampoule";
        a.style.color = couleurs[i % couleurs.length];
        a.style.animationDelay = ((i * 0.37) % 1.6).toFixed(2) + "s";
        a.style.marginTop = (4 + Math.round(Math.sin((i / n) * Math.PI * 6) * 2 + 2)) + "px";
        g.appendChild(a);
      }
    }
    guirlande();
    document.body.appendChild(g);

    /* ── Paillettes dorées et flocons qui tombent doucement ── */
    var canvas = null, raf = 0;
    function neige() {
      if (calme || canvas) return;
      canvas = document.createElement("canvas");
      canvas.className = "ef-neige";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
      var ctx = canvas.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0;
      var max = parseInt(d.flocons, 10) || 28, parts = [];
      function taille() { W = innerWidth; H = innerHeight; canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + "px"; canvas.style.height = H + "px"; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
      function nouvelle(haut) {
        var etoile = Math.random() < 0.45;
        return { x: Math.random() * W, y: haut ? -10 : Math.random() * H, r: etoile ? 2.2 + Math.random() * 2.6 : 1.2 + Math.random() * 2, v: 0.25 + Math.random() * 0.55, o: Math.random() * Math.PI * 2, etoile: etoile,
          c: etoile ? (Math.random() < 0.5 ? OR_CLAIR : OR) : (Math.random() < 0.7 ? "#ffffff" : "#ffe7b0"), a: 0.45 + Math.random() * 0.45 };
      }
      taille();
      var n = innerWidth < 640 ? Math.round(max * 0.5) : max;
      for (var i = 0; i < n; i++) parts.push(nouvelle(false));
      addEventListener("resize", taille);
      var t0 = 0;
      function image(t) {
        raf = requestAnimationFrame(image);
        if (t - t0 < 30) return; // ~30 images/s : léger pour les téléphones
        t0 = t;
        ctx.clearRect(0, 0, W, H);
        for (var i = 0; i < parts.length; i++) {
          var p = parts[i];
          p.y += p.v; p.o += 0.02; p.x += Math.sin(p.o) * 0.35;
          if (p.y > H + 10) parts[i] = p = nouvelle(true);
          ctx.globalAlpha = p.a * (0.75 + 0.25 * Math.sin(p.o * 2));
          ctx.fillStyle = p.c;
          if (p.etoile) {
            var r = p.r, x = p.x, y = p.y;
            ctx.beginPath();
            ctx.moveTo(x, y - r * 1.6); ctx.quadraticCurveTo(x, y, x + r * 1.6, y); ctx.quadraticCurveTo(x, y, x, y + r * 1.6); ctx.quadraticCurveTo(x, y, x - r * 1.6, y); ctx.quadraticCurveTo(x, y, x, y - r * 1.6);
            ctx.fill();
          } else {
            ctx.shadowColor = "rgba(120,90,40,.35)"; ctx.shadowBlur = 2;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;
          }
        }
      }
      raf = requestAnimationFrame(image);
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) cancelAnimationFrame(raf); else if (canvas) raf = requestAnimationFrame(image);
      });
    }
    function arreterNeige() { cancelAnimationFrame(raf); if (canvas) canvas.remove(); canvas = null; }
    neige();
    addEventListener("resize", guirlande);
    // Si l'application redessine la page (changement d'écran), on remet la décoration en place.
    setInterval(function () {
      if (!g.isConnected) document.body.appendChild(g);
      if (canvas && !canvas.isConnected) document.body.appendChild(canvas);
    }, 3000);

    /* ── Logos : bonnet de fête et lueur dorée ── */
    var SVG_BONNET = '<svg viewBox="0 0 64 56" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><path d="M6 44 C14 22 30 6 50 8 C44 14 46 24 54 34 L58 44 Z" fill="' + ROUGE + '"/><path d="M50 8 C44 14 46 24 54 34" fill="none" stroke="#8e1c1c" stroke-width="2" opacity=".5"/><rect x="2" y="40" width="60" height="12" rx="6" fill="#fff"/><circle cx="54" cy="35" r="7" fill="#fff"/></svg>';
    var selecteur = d.logos || "";
    var vus = typeof WeakSet === "function" ? new WeakSet() : null;
    function habiller() {
      if (!selecteur) return;
      var logos;
      try { logos = document.querySelectorAll(selecteur); } catch (e) { return; }
      for (var i = 0; i < logos.length; i++) {
        var el = logos[i];
        if ((vus && vus.has(el)) || el.getAttribute("data-ef")) continue;
        if (vus) vus.add(el); else el.setAttribute("data-ef", "1");
        if (!calme) el.classList.add("ef-logo");
        poserBonnet(el);
      }
    }
    function poserBonnet(el) {
      var parent = el.parentElement;
      if (!parent) return;
      if (getComputedStyle(parent).position === "static") parent.style.position = "relative";
      var b = document.createElement("span");
      b.className = "ef-bonnet";
      b.setAttribute("aria-hidden", "true");
      b.innerHTML = SVG_BONNET;
      parent.appendChild(b);
      function placer() {
        var h = el.getBoundingClientRect().height;
        if (!h) { b.style.display = "none"; return; }
        b.style.display = "";
        var w = Math.max(16, Math.min(44, h * 0.72));
        b.style.width = w + "px";
        b.style.height = (w * 0.875) + "px";
        b.style.left = (el.offsetLeft - w * 0.32) + "px";
        b.style.top = (el.offsetTop - w * 0.42) + "px";
      }
      placer();
      if (typeof ResizeObserver === "function") new ResizeObserver(placer).observe(el);
      addEventListener("resize", placer);
    }
    habiller();
    // Applications (Next.js, React) : les logos peuvent apparaître après coup.
    if (selecteur && typeof MutationObserver === "function") {
      var attente = 0;
      new MutationObserver(function () { clearTimeout(attente); attente = setTimeout(habiller, 200); }).observe(document.body, { childList: true, subtree: true });
    }

    /* ── Petit message de vœux, une seule fois pendant la période ── */
    var cle = "eledji-fetes-2026-voeux";
    var vues = parseInt(ls.get(cle) || "0", 10) || 0;
    if (d.message && vues < 2) { // affiché au plus deux fois, jamais après l'avoir fermé
      setTimeout(function () {
        ls.set(cle, String(vues + 1));
        var v = document.createElement("div");
        v.className = "ef-voeux";
        v.setAttribute("role", "status");
        var html = "<button class='ef-fermer' aria-label='Fermer'>×</button><b>" + (d.titre || "Joyeuses fêtes !") + "</b><p>" + d.message + "</p><div class='ef-actions'>";
        if (d.lien) html += "<a href='" + d.lien + "'>" + (d.libelle || "Découvrir") + "</a>";
        if (!reduit) html += "<button class='ef-calme'>" + (calme ? "Remettre les animations" : "Couper les animations") + "</button>";
        v.innerHTML = html + "</div>";
        function fermer() { ls.set(cle, "9"); v.remove(); }
        v.querySelector(".ef-fermer").onclick = fermer;
        var lien = v.querySelector("a");
        if (lien) lien.addEventListener("click", function () { ls.set(cle, "9"); });
        var bc = v.querySelector(".ef-calme");
        if (bc) bc.onclick = function () {
          calme = !calme;
          ls.set("eledji-fetes-calme", calme ? "1" : "0");
          document.documentElement.classList.toggle("ef-anim", !calme);
          var logos = document.querySelectorAll(".ef-logo, [data-ef]");
          if (calme) { arreterNeige(); for (var i = 0; i < logos.length; i++) logos[i].classList.remove("ef-logo"); }
          else neige();
          fermer();
        };
        document.body.appendChild(v);
        setTimeout(function () { if (v.isConnected) { v.style.transition = "opacity .5s"; v.style.opacity = "0"; setTimeout(function () { v.remove(); }, 500); } }, 14000);
      }, 2500);
    }
  });
})();
