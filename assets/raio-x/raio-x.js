/* NexVita · Raio-X Operacional · interface da página /raio-x/.
   Sem segredo ou token aqui: o envio ao CRM é público (CORS só nexvita.com) e o Meta Pixel fica desligado
   até o PIXEL_ID real ser informado. Com PIXEL_ID preenchido, o Pixel só carrega com o aceite de cookies
   (localStorage "nv_consent" = "sim", o mesmo do resto do site). */
(function () {
  "use strict";
  var RX = window.NVRaioX;
  var PIXEL_ID = ""; /* Meta Pixel: vazio = desligado (não carrega nada). Preencher só com o ID informado pelo tráfego. */
  var KEY_CONSENT = "nv_consent", KEY_RASTREIO = "nv_rx_rastreio";
  var $ = function (s, el) { return (el || document).querySelector(s); };

  var estado = { i: 0, r: {}, inicio: null, cls: null, iniciou: false, enviando: false };

  /* ---------- rastreio (UTMs + click ids) ---------- */
  function guardado() { try { return JSON.parse(sessionStorage.getItem(KEY_RASTREIO) || "{}") || {}; } catch (e) { return {}; } }
  var rastreio = RX.lerRastreio(location.search, guardado());
  try { sessionStorage.setItem(KEY_RASTREIO, JSON.stringify(rastreio)); } catch (e) {}

  /* ---------- Meta Pixel (desligado enquanto PIXEL_ID = "") ---------- */
  function consent() { try { return localStorage.getItem(KEY_CONSENT); } catch (e) { return null; } }
  function pixelOk() { return !!PIXEL_ID && consent() === "sim"; }
  function carregarPixel() {
    if (!pixelOk() || window.fbq) return;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,"script","https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", PIXEL_ID);
    window.fbq("track", "PageView", {}, { eventID: RX.gerarEventId("pv") });
  }
  function evento(nome, params, eventId, custom) {
    if (!pixelOk()) return;
    carregarPixel();
    try { window.fbq(custom ? "trackCustom" : "track", nome, params || {}, { eventID: eventId }); } catch (e) {}
  }
  function bannerCookies() {
    if (!PIXEL_ID || consent() || $("#nv-cookies")) return;
    var b = document.createElement("div");
    b.id = "nv-cookies"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Aviso de cookies");
    b.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;max-width:406px;margin:0 auto;background:#07383D;color:#FAFAFA;border-radius:12px;padding:12px 14px;font-size:13.5px;line-height:1.4;z-index:10";
    b.innerHTML = '<p>Usamos cookies de medição e de anúncios (Meta) só com a sua permissão. <a href="/privacidade/" style="color:#9FC3C4">Política de privacidade</a>.</p>' +
      '<p style="margin-top:8px;display:flex;gap:8px;justify-content:flex-end"><button type="button" data-c="nao" style="background:none;border:1px solid #9FC3C4;color:#FAFAFA;border-radius:8px;padding:6px 12px">Recusar</button>' +
      '<button type="button" data-c="sim" style="background:#FAFAFA;border:0;color:#07383D;border-radius:8px;padding:6px 12px;font-weight:600">Aceitar</button></p>';
    document.body.appendChild(b);
    b.addEventListener("click", function (ev) {
      var c = ev.target && ev.target.getAttribute("data-c"); if (!c) return;
      try { localStorage.setItem(KEY_CONSENT, c); } catch (e) {}
      b.remove(); if (c === "sim") carregarPixel();
    });
  }

  /* ---------- telas ---------- */
  function mostrar(id) {
    ["tela-abertura", "tela-pergunta", "tela-resultado"].forEach(function (t) { $("#" + t).hidden = t !== id; });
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
    var fbp = RX.lerCookie(document.cookie, "_fbp"), fbc = RX.montarFbc(RX.lerCookie(document.cookie, "_fbc"), rastreio.fbclid);
    if (enviar) {
      var payload = RX.montarPayload({
        nome: nome, telefone: tel, email: email, rastreio: rastreio, honeypot: $("#f-website").value,
        started_at: estado.inicio, codigo: codigo, respostas: estado.r, cls: estado.cls, event_id: eventId,
        fbp: fbp, fbc: fbc, landing_url: location.origin + location.pathname, referrer: /^https?:\/\//.test(document.referrer) ? document.referrer.slice(0, 2000) : ""
      });
      try {
        fetch(RX.INTAKE_URL, { method: "POST", keepalive: true, mode: "cors", credentials: "omit", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) }).catch(function () {});
      } catch (e) {}
    }
    evento("Lead", { content_name: "raio_x_whatsapp_click", resultado: estado.cls.resultado, porte: estado.cls.porte, flag_captacao: estado.cls.flag_captacao ? "true" : "false" }, eventId, false);
    var url = RX.urlWhatsApp(RX.mensagemWhatsApp(estado.r, estado.cls, codigo));
    var fb = $("#wa-fallback"); $("#wa-fallback-a").href = url; fb.hidden = false;
    setTimeout(function () { estado.enviando = false; location.href = url; }, 250);
  }

  document.addEventListener("DOMContentLoaded", function () {
    $("#bt-comecar").addEventListener("click", iniciar);
    $("#bt-voltar").addEventListener("click", function () { if (estado.i > 0) { estado.i--; desenharPergunta(); } else mostrar("tela-abertura"); });
    $("#bt-wa").addEventListener("click", irParaWhatsApp);
    $("#bt-refazer").addEventListener("click", function () { $("#wa-fallback").hidden = true; mostrar("tela-abertura"); });
    carregarPixel(); bannerCookies();
  });
})();
