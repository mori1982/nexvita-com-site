/* NexVita · Raio-X Operacional · interface da página /raio-x/.
   Sem segredo ou token aqui: o envio ao CRM é público (CORS só nexvita.com) e o Meta Pixel
   só carrega com o aceite de cookies
   (localStorage "nv_consent_v2" = "sim", o mesmo do resto do site). */
(function () {
  "use strict";
  var RX = window.NVRaioX;
  var PIXEL_ID = "1092369830292295"; /* Meta Pixel "NexVita Site" (confirmado pelo tráfego em 12/12). Só carrega com aceite de cookies. */
  var KEY_CONSENT = "nv_consent_v2", OLD_KEY_CONSENT = "nv_consent", KEY_RASTREIO = "nv_rx_rastreio", KEY_USADO = "nv_rx_codigo_usado", KEY_RELOAD = "nv_rx_estado_reload";
  var ESPERA_FALLBACK_MS = 3500; /* se a página seguir visível esse tempo depois do wa.me, o WhatsApp não abriu */
  var $ = function (s, el) { return (el || document).querySelector(s); };

  var estado = { i: 0, r: {}, inicio: null, cls: null, iniciou: false, enviando: false, usado: null, saiu: false, timerFb: null };

  /* ---------- rastreio (UTMs + click ids) ---------- */
  function guardado() { try { return JSON.parse(sessionStorage.getItem(KEY_RASTREIO) || "{}") || {}; } catch (e) { return {}; } }
  var rastreio = RX.lerRastreio(location.search, guardado());
  try { sessionStorage.setItem(KEY_RASTREIO, JSON.stringify(rastreio)); } catch (e) {}

  /* ---------- Meta Pixel (só com aceite de cookies) ---------- */
  function consent() { try { return localStorage.getItem(KEY_CONSENT); } catch (e) { return null; } }
  function travarConsentAntigo() { try { localStorage.setItem(OLD_KEY_CONSENT, "nao"); } catch (e) {} }
  function pixelOk() { return !!PIXEL_ID && consent() === "sim"; }
  function limparCookies() {
    try {
      var h = location.hostname, partes = h.split("."), doms = [""];
      if (h) { doms.push(h); doms.push("." + h); }
      if (partes.length >= 2) { var base = partes.slice(-2).join("."); doms.push(base); doms.push("." + base); }
      var cs = String(document.cookie || "").split(/;\s*/);
      for (var i = 0; i < cs.length; i++) {
        var j = cs[i].indexOf("="); if (j <= 0) continue;
        var n = cs[i].slice(0, j);
        if (n === "_fbp" || n === "_fbc" || n.indexOf("_ga") === 0 || n.indexOf("_gcl") === 0) {
          for (var d = 0; d < doms.length; d++) {
            var dm = doms[d] ? "; domain=" + doms[d] : "";
            document.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=/" + dm;
          }
        }
      }
    } catch (e) {}
  }
  function salvarEstadoReload() {
    try {
      var tela = !$("#tela-resultado").hidden ? "tela-resultado" : !$("#tela-pergunta").hidden ? "tela-pergunta" : "tela-abertura";
      var snap = {
        i: estado.i, r: estado.r, inicio: estado.inicio, iniciou: estado.iniciou, tela: tela,
        usado: estado.usado ? { codigo: estado.usado.codigo, url: estado.usado.url } : null,
        reabrirVisivel: $("#bt-wa-reabrir") ? !$("#bt-wa-reabrir").hidden : false,
        form: {
          nome: $("#f-nome") ? $("#f-nome").value : "",
          tel: $("#f-tel") ? $("#f-tel").value : "",
          email: $("#f-email") ? $("#f-email").value : "",
          aceite: $("#f-aceite") ? $("#f-aceite").checked : false
        }
      };
      sessionStorage.setItem(KEY_RELOAD, JSON.stringify(snap));
    } catch (e) {}
  }
  function restaurarEstadoReload() {
    var raw = null;
    try { raw = sessionStorage.getItem(KEY_RELOAD); sessionStorage.removeItem(KEY_RELOAD); } catch (e) {}
    if (!raw) return;
    try {
      var snap = JSON.parse(raw);
      if (!snap || typeof snap !== "object") return;
      estado.i = typeof snap.i === "number" ? snap.i : 0;
      estado.r = snap.r && typeof snap.r === "object" ? snap.r : {};
      estado.inicio = snap.inicio || null;
      estado.iniciou = !!snap.iniciou;
      if (snap.form) {
        if ($("#f-nome")) $("#f-nome").value = snap.form.nome || "";
        if ($("#f-tel")) $("#f-tel").value = snap.form.tel || "";
        if ($("#f-email")) $("#f-email").value = snap.form.email || "";
        if ($("#f-aceite")) $("#f-aceite").checked = !!snap.form.aceite;
      }
      if (snap.tela === "tela-resultado" && RX.validar(estado.r)) {
        concluir();
        if (snap.usado && snap.usado.codigo && snap.usado.url) {
          estado.usado = { codigo: snap.usado.codigo, url: snap.usado.url };
          estado.enviando = true;
          mostrarEnviado();
          if (snap.reabrirVisivel && $("#bt-wa-reabrir")) $("#bt-wa-reabrir").hidden = false;
        }
      } else if (snap.tela === "tela-pergunta") desenharPergunta();
    } catch (e) {}
  }
  function carregarPixel() {
    if (!pixelOk() || window.fbq) return;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,"script","https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("set", "autoConfig", false, PIXEL_ID);
    window.fbq("init", PIXEL_ID);
    window.fbq("track", "PageView", {}, { eventID: RX.gerarEventId("pv") });
  }
  function evento(nome, params, eventId, custom) {
    if (!pixelOk()) return;
    carregarPixel();
    try { window.fbq(custom ? "trackCustom" : "track", nome, params || {}, { eventID: eventId }); } catch (e) {}
  }
  /* O aviso fica fixo. Enquanto ele está aberto, o .app encolhe na mesma altura
     (--nv-cookies-espaco) para o botão Começar Raio-X não ficar por baixo.
     Se ainda assim o texto não cabe, a foto da abertura cede a diferença. */
  function ajustarAbertura() {
    var foto = $(".t1-foto"), scroll = $(".t1-scroll");
    if (!foto || !scroll) return;
    foto.style.height = "";
    foto.style.flex = "";
    scroll.classList.remove("nv-rola");
    if (!document.body.classList.contains("nv-cookies-aberto") || $("#tela-abertura").hidden) return;
    var deficit = scroll.scrollHeight - scroll.clientHeight;
    if (deficit > 1) {
      var nova = Math.max(0, Math.floor(foto.getBoundingClientRect().height - deficit));
      if (nova < 96) nova = 0;
      foto.style.flex = "0 0 " + nova + "px";
      foto.style.height = nova + "px";
    }
    if (scroll.scrollHeight > scroll.clientHeight + 1) scroll.classList.add("nv-rola");
  }
  function medirCookies(b) {
    if (!b.isConnected) return;
    var bottom = 12;
    try { bottom = parseFloat(getComputedStyle(b).bottom) || 12; } catch (e) {}
    document.documentElement.style.setProperty("--nv-cookies-espaco", Math.ceil(b.offsetHeight + bottom + 8) + "px");
    ajustarAbertura();
  }
  function soltarCookies(b) {
    if (b._nvObs) b._nvObs.disconnect();
    if (b._nvMedir) window.removeEventListener("resize", b._nvMedir);
    document.body.classList.remove("nv-cookies-aberto");
    document.documentElement.style.removeProperty("--nv-cookies-espaco");
    ajustarAbertura();
  }
  function bannerCookies(forcar) {
    if (!PIXEL_ID || (!forcar && consent()) || $("#nv-cookies")) return;
    var b = document.createElement("div");
    b.id = "nv-cookies"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Aviso de cookies");
    b.innerHTML = '<p>Usamos cookies de medição (Google Analytics) e de anúncios (Google Ads e Meta) só com a sua permissão. <a href="/privacidade/">Política de privacidade</a>.</p>' +
      '<div class="nv-cookies-acoes"><button type="button" data-c="nao">Recusar</button>' +
      '<button type="button" data-c="sim">Aceitar</button></div>';
    document.documentElement.style.setProperty("--nv-cookies-espaco", "140px");
    document.body.classList.add("nv-cookies-aberto");
    document.body.appendChild(b);
    b._nvMedir = function () { medirCookies(b); };
    b._nvMedir();
    if (window.ResizeObserver) {
      b._nvObs = new ResizeObserver(b._nvMedir);
      b._nvObs.observe(b);
    }
    window.addEventListener("resize", b._nvMedir);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { medirCookies(b); });
    b.addEventListener("click", function (ev) {
      var alvo = ev.target && ev.target.closest ? ev.target.closest("[data-c]") : null;
      var c = alvo && alvo.getAttribute("data-c"); if (!c) return;
      try { localStorage.setItem(KEY_CONSENT, c); } catch (e) {}
      soltarCookies(b);
      b.remove();
      if (c === "sim") {
        if (window.fbq) { try { window.fbq("consent", "grant"); } catch (e) {} }
        else carregarPixel();
      } else {
        limparCookies();
        if (window.fbq) {
          try { window.fbq("consent", "revoke"); } catch (e) {}
          salvarEstadoReload();
          location.reload();
        }
      }
    });
  }

  /* ---------- telas ---------- */
  function mostrar(id) {
    ["tela-abertura", "tela-pergunta", "tela-resultado"].forEach(function (t) {
      var el = $("#" + t);
      el.hidden = t !== id;
      if (t === id) el.scrollTop = 0;
    });
    var meio = $(".t1-scroll");
    if (meio && id === "tela-abertura") { meio.scrollTop = 0; ajustarAbertura(); }
    window.scrollTo(0, 0);
  }
  function desenharPergunta() {
    var q = RX.PERGUNTAS[estado.i], n = estado.i + 1;
    $("#q-num").textContent = "Pergunta " + n + " de 5";
    $("#q-tempo").textContent = "≈ " + Math.max(10, 60 - estado.i * 12) + " s restantes";
    $("#q-barra").style.width = (n * 20) + "%";
    $("#q-barra").parentNode.setAttribute("aria-valuenow", String(n));
    $("#q-olho").textContent = q.olho;
    $("#q-titulo").textContent = q.titulo;
    var ul = $("#q-opcoes"); ul.textContent = "";
    q.opcoes.forEach(function (o) {
      var li = document.createElement("li"), bt = document.createElement("button"), sp = document.createElement("span"), b = document.createElement("b"), rad = document.createElement("span");
      bt.type = "button"; bt.className = "op" + (estado.r[q.id] === o.v ? " sel" : "");
      bt.setAttribute("aria-pressed", estado.r[q.id] === o.v ? "true" : "false");
      b.textContent = o.t; sp.appendChild(b); rad.className = "rad"; bt.appendChild(sp); bt.appendChild(rad);
      bt.addEventListener("click", function () { responder(q.id, o.v, bt); });
      li.appendChild(bt); ul.appendChild(li);
    });
    mostrar("tela-pergunta");
    $("#q-titulo").focus({ preventScroll: true });
  }
  function responder(id, v, bt) {
    estado.r[id] = v;
    Array.prototype.forEach.call(document.querySelectorAll("#q-opcoes .op"), function (x) { x.classList.remove("sel"); x.setAttribute("aria-pressed", "false"); });
    bt.classList.add("sel"); bt.setAttribute("aria-pressed", "true");
    if (id === "p1" && !estado.iniciou) { estado.iniciou = true; evento("RaioX_Start", { p1: v }, RX.gerarEventId("start"), true); }
    setTimeout(function () {
      if (estado.i < 4) { estado.i++; desenharPergunta(); } else concluir();
    }, 180);
  }
  function concluir() {
    var cls = RX.classificar(estado.r); estado.cls = cls;
    Array.prototype.forEach.call(document.querySelectorAll("[data-res]"), function (s) { s.hidden = s.getAttribute("data-res") !== cls.resultado; });
    $("#aviso-captacao").hidden = !cls.flag_captacao;
    $("#form-erro").hidden = true;
    mostrar("tela-resultado");
    evento("RaioX_Complete", { resultado: cls.resultado, porte: cls.porte, flag_captacao: cls.flag_captacao ? "true" : "false" }, RX.gerarEventId("complete"), true);
  }
  function iniciar() {
    estado.i = 0; estado.r = {}; estado.cls = null; estado.enviando = false;
    if (!estado.inicio) estado.inicio = new Date().toISOString();
    desenharPergunta();
  }

  /* ---------- clique final: CRM (opcional) + Lead + WhatsApp ---------- */
  function irParaWhatsApp() {
    if (!estado.cls || estado.enviando) return;
    var nome = $("#f-nome").value.trim(), telIn = $("#f-tel").value, email = $("#f-email").value.trim();
    var aceite = $("#f-aceite").checked, tel = RX.telefoneValido(telIn), erro = $("#form-erro");
    $("#f-tel").removeAttribute("aria-invalid"); $("#f-email").removeAttribute("aria-invalid"); $("#f-nome").removeAttribute("aria-invalid");
    var enviar = false;
    if (aceite) {
      var falha = nome.length < 2 ? ["#f-nome", "Informe seu nome."] : !tel ? ["#f-tel", "Confira o WhatsApp com DDD (celular)."] : !RX.emailValido(email) ? ["#f-email", "Confira o e-mail ou deixe em branco."] : null;
      if (falha) { erro.textContent = falha[1]; erro.hidden = false; $(falha[0]).setAttribute("aria-invalid", "true"); $(falha[0]).focus(); return; }
      enviar = true;
    }
    erro.hidden = true; estado.enviando = true;
    var codigo = RX.gerarCodigoRX(), eventId = RX.gerarEventId("lead");
    var ok = pixelOk(), fbp = ok ? RX.lerCookie(document.cookie, "_fbp") : "", fbc = ok ? RX.montarFbc(RX.lerCookie(document.cookie, "_fbc"), rastreio.fbclid) : "";
    var versaoAceite = ($("#f-aceite") && $("#f-aceite").getAttribute("data-versao")) || RX.CONSENTIMENTO_VERSAO;
    if (enviar) {
      var payload = RX.montarPayload({
        nome: nome, telefone: tel, email: email, rastreio: rastreio, honeypot: $("#f-website").value,
        started_at: estado.inicio, codigo: codigo, respostas: estado.r, cls: estado.cls, event_id: eventId,
        consent_text_version: versaoAceite, cookies_consent: ok, fbp: fbp, fbc: fbc,
        landing_url: location.origin + location.pathname, referrer: /^https?:\/\//.test(document.referrer) ? document.referrer.slice(0, 2000) : ""
      });
      try {
        fetch(RX.INTAKE_URL, { method: "POST", keepalive: true, mode: "cors", credentials: "omit", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) }).catch(function () {});
      } catch (e) {}
    }
    evento("Lead", { content_name: "raio_x_whatsapp_click", resultado: estado.cls.resultado, porte: estado.cls.porte, flag_captacao: estado.cls.flag_captacao ? "true" : "false" }, eventId, false);
    var url = RX.urlWhatsApp(RX.mensagemWhatsApp(estado.r, estado.cls, codigo));
    marcarUsado(codigo, url);
    setTimeout(function () { mostrarEnviado(); abrirWhatsApp(); }, 250);
  }

  /* ---------- código já usado: um código, uma abertura (reabrir só a pedido) ---------- */
  function marcarUsado(codigo, url) {
    estado.usado = { codigo: codigo, url: url };
    try { sessionStorage.setItem(KEY_USADO, JSON.stringify({ codigo: codigo, em: new Date().toISOString() })); } catch (e) {}
  }
  function mostrarEnviado() {
    $("#wa-fallback-a").href = estado.usado.url;
    $("#wa-codigo").textContent = estado.usado.codigo;
    $("#bt-wa").hidden = true;
    $("#wa-fallback").hidden = true;
    $("#bt-wa-reabrir").hidden = true;
    $("#wa-enviado").hidden = false;
  }
  function abrirWhatsApp() {
    estado.saiu = false;
    clearTimeout(estado.timerFb);
    estado.timerFb = setTimeout(function () { if (!estado.saiu) $("#wa-fallback").hidden = false; }, ESPERA_FALLBACK_MS);
    location.href = estado.usado.url;
  }
  function saiu() { estado.saiu = true; clearTimeout(estado.timerFb); }
  function voltou() {
    if (!estado.usado || $("#wa-enviado").hidden) return;
    $("#wa-fallback").hidden = true;
    $("#bt-wa-reabrir").hidden = false;
  }
  function limparEnvio() {
    clearTimeout(estado.timerFb);
    estado.usado = null; estado.saiu = false; estado.enviando = false;
    try { sessionStorage.removeItem(KEY_USADO); } catch (e) {}
    $("#wa-enviado").hidden = true; $("#bt-wa-reabrir").hidden = true; $("#wa-fallback").hidden = true; $("#bt-wa").hidden = false;
  }

  document.addEventListener("DOMContentLoaded", function () {
    $("#bt-comecar").addEventListener("click", iniciar);
    $("#bt-voltar").addEventListener("click", function () { if (estado.i > 0) { estado.i--; desenharPergunta(); } else mostrar("tela-abertura"); });
    $("#bt-wa").addEventListener("click", irParaWhatsApp);
    $("#bt-refazer").addEventListener("click", function () { limparEnvio(); mostrar("tela-abertura"); });
    $("#bt-wa-reabrir").addEventListener("click", function () { if (estado.usado) { $("#bt-wa-reabrir").hidden = true; abrirWhatsApp(); } });
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") saiu(); else if (estado.saiu) voltou(); });
    window.addEventListener("pagehide", saiu);
    window.addEventListener("blur", function () { if (estado.usado) saiu(); });
    window.addEventListener("focus", function () { if (estado.saiu) voltou(); });
    window.addEventListener("pageshow", function (ev) {
      if (ev.persisted && estado.usado) { saiu(); voltou(); }
      if (ev.persisted) {
        var b = $("#nv-cookies");
        if (b && consent()) { soltarCookies(b); b.remove(); }
      }
    });
    window.addEventListener("storage", function () {
      var b = $("#nv-cookies");
      if (b && consent()) { soltarCookies(b); b.remove(); }
    });
    travarConsentAntigo();
    if (consent() === "nao") limparCookies();
    restaurarEstadoReload();
    carregarPixel(); bannerCookies();
    Array.prototype.forEach.call(document.querySelectorAll("[data-cookies]"), function (a) {
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        try { localStorage.removeItem(KEY_CONSENT); } catch (e) {}
        limparCookies();
        if (window.fbq) { try { window.fbq("consent", "revoke"); } catch (e) {} }
        bannerCookies(true);
      });
    });
  });
})();
