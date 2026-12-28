/* NexVita · Raio-X Operacional de 60 s · regra determinística (sem IA, roda no navegador).
   Fonte: proposta comercial final de 12/12/2026 (5 toques, P2=C e P3=C valem 0, saída 0x0).
   Este arquivo não tem DOM: é testado em Node (module.exports) e usado no site (window.NVRaioX). */
(function (root) {
  "use strict";
  var VERSAO_REGRA = "raio-x-60s-v1";
  var WA_NUMERO = "5511968208000";

  var PERGUNTAS = [
    { id: "p1", olho: "Onde está o gargalo", titulo: "Onde a operação da clínica mais trava ou gera retrabalho hoje?", opcoes: [
      { v: "A", t: "WhatsApp lotado e recepção correndo para responder pacientes", p1: 2, p2: 0, rotulo: "WhatsApp e recepção travados" },
      { v: "B", t: "Fechamento do mês, repasse médico e conferência de cartão e PIX", p1: 0, p2: 2, rotulo: "Fechamento e repasse médico" },
      { v: "C", t: "Os dois pesam igual no dia a dia", p1: 1, p2: 1, rotulo: "WhatsApp e financeiro juntos" },
      { v: "D", t: "Hoje minha maior dor é trazer pacientes novos (captação)", p1: 0, p2: 0, rotulo: "Captação de novos pacientes" } ] },
    { id: "p2", olho: "WhatsApp da clínica", titulo: "No WhatsApp da clínica, o que mais acontece no expediente?", opcoes: [
      { v: "A", t: "Paciente pergunta preço ou horário e fica esperando retorno da recepção", p1: 2, p2: 0, rotulo: "Demora para responder pacientes" },
      { v: "B", t: "Cada pessoa responde de um jeito ou se perdem vagas quando alguém cancela", p1: 2, p2: 0, rotulo: "Respostas sem padrão claro" },
      { v: "C", t: "O WhatsApp flui bem hoje", p1: 0, p2: 0, rotulo: "WhatsApp flui bem hoje" } ] },
    { id: "p3", olho: "Fechamento e repasse", titulo: "Como está o fechamento financeiro e o repasse dos médicos hoje?", opcoes: [
      { v: "A", t: "Muito manual, em planilhas, tomando horas e com risco de erro ou atraso", p1: 0, p2: 2, rotulo: "Repasse manual em planilhas" },
      { v: "B", t: "Dá trabalho cruzar atendimentos com cartão, PIX e prever o caixa dos próximos meses", p1: 0, p2: 2, rotulo: "Cruzar cartão, PIX e caixa" },
      { v: "C", t: "O financeiro e o repasse já rodam organizados", p1: 0, p2: 0, rotulo: "Financeiro e repasse organizados" } ] },
    { id: "p4", olho: "Porte da clínica", titulo: "Quantos profissionais atendem na clínica hoje?", opcoes: [
      { v: "A", t: "1 a 3 profissionais", p1: 0, p2: 0, rotulo: "1 a 3 profissionais" },
      { v: "B", t: "4 a 10 profissionais", p1: 0, p2: 0, rotulo: "4 a 10 profissionais" },
      { v: "C", t: "Mais de 10 profissionais ou mais de uma unidade", p1: 0, p2: 0, rotulo: "Mais de 10 profissionais" } ] },
    { id: "p5", olho: "Prioridade do mês", titulo: "Se pudesse aliviar uma rotina ainda neste mês, qual escolheria primeiro?", opcoes: [
      { v: "A", t: "A recepção ter respostas e horários prontos no WhatsApp para revisar e enviar", p1: 2, p2: 0, rotulo: "Respostas prontas no WhatsApp" },
      { v: "B", t: "Ter fechamento, repasse médico e projeção de caixa organizados em um painel só", p1: 0, p2: 2, rotulo: "Painel de repasse e caixa" },
      { v: "C", t: "Quero ver uma operação real funcionando antes de escolher por onde começar", p1: 0, p2: 0, rotulo: "Ver operação real primeiro" } ] }
  ];

  var RESULTADO_ROTULO = {
    porta_1: "Porta 1 — Copiloto Supervisionado de Atendimento (WhatsApp)",
    porta_2: "Porta 2 — Fechamento e Repasse Médico Assistido",
    exploratoria: "Conversa exploratória (operação encaminhada)"
  };
  var PORTE = { A: "1_3", B: "4_10", C: "10_mais" };

  function opcao(i, v) {
    var ops = PERGUNTAS[i].opcoes;
    for (var k = 0; k < ops.length; k++) if (ops[k].v === v) return ops[k];
    return null;
  }

  /* respostas: { p1:"A".."D", p2..p5:"A".."C" } */
  function validar(r) {
    if (!r) return false;
    for (var i = 0; i < PERGUNTAS.length; i++) if (!opcao(i, r[PERGUNTAS[i].id])) return false;
    return true;
  }

  function classificar(r) {
    if (!validar(r)) throw new Error("respostas_invalidas");
    var a = 0, b = 0, pontuam = [0, 1, 2, 4]; /* P1, P2, P3, P5 (P4 não pontua) */
    for (var k = 0; k < pontuam.length; k++) {
      var o = opcao(pontuam[k], r[PERGUNTAS[pontuam[k]].id]);
      a += o.p1; b += o.p2;
    }
    var resultado, criterio;
    if (a === 0 && b === 0) { resultado = "exploratoria"; criterio = "zero_zero"; }
    else if (a > b) { resultado = "porta_1"; criterio = "pontos"; }
    else if (b > a) { resultado = "porta_2"; criterio = "pontos"; }
    else if (r.p5 === "A") { resultado = "porta_1"; criterio = "desempate_p5"; }
    else if (r.p5 === "B") { resultado = "porta_2"; criterio = "desempate_p5"; }
    else if (r.p1 === "A") { resultado = "porta_1"; criterio = "desempate_p1"; }
    else if (r.p1 === "B") { resultado = "porta_2"; criterio = "desempate_p1"; }
    else { resultado = r.p4 === "A" ? "porta_1" : "porta_2"; criterio = "desempate_p4"; }
    return {
      resultado: resultado, criterio: criterio, pontos_porta_1: a, pontos_porta_2: b,
      porte: PORTE[r.p4], flag_captacao: r.p1 === "D", versao_regra: VERSAO_REGRA
    };
  }

  var ALFABETO = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; /* sem 0/O, 1/I/L */
  function bytesAleatorios(n, rng) {
    var u = new Uint8Array(n);
    if (rng) { rng(u); return u; }
    var c = (typeof crypto !== "undefined" && crypto.getRandomValues) ? crypto : null;
    if (c) c.getRandomValues(u); else for (var i = 0; i < n; i++) u[i] = Math.floor(Math.random() * 256);
    return u;
  }
  function gerarCodigoRX(rng) {
    var u = bytesAleatorios(4, rng), s = "RX-";
    for (var i = 0; i < 4; i++) s += ALFABETO[u[i] % ALFABETO.length];
    return s;
  }
  function gerarEventId(prefixo, rng) {
    var u = bytesAleatorios(10, rng), h = "";
    for (var i = 0; i < u.length; i++) h += (u[i] < 16 ? "0" : "") + u[i].toString(16);
    return (prefixo || "rx") + "-" + Date.now().toString(36) + "-" + h;
  }

  function mensagemWhatsApp(r, cls, codigo) {
    var L = function (i) { return opcao(i, r[PERGUNTAS[i].id]).rotulo; };
    return "Olá, Gustavo! Fiz o Raio-X de 60 segundos no site da NexVita e quero marcar a conversa de 20 minutos para ver uma operação real em funcionamento.\n\n" +
      "Resumo da minha clínica:\n" +
      "- Gargalo principal: " + L(0) + "\n" +
      "- WhatsApp/recepção: " + L(1) + "\n" +
      "- Fechamento/repasse: " + L(2) + "\n" +
      "- Porte: " + L(3) + "\n" +
      "- Prioridade neste mês: " + L(4) + "\n" +
      "- Sugestão do Raio-X: " + RESULTADO_ROTULO[cls.resultado] +
      (codigo ? "\n\nCódigo do Raio-X: " + codigo : "");
  }
  function urlWhatsApp(texto) {
    return "https://wa.me/" + WA_NUMERO + "?text=" + encodeURIComponent(texto);
  }

  var CAMPOS_RASTREIO = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"];
  /* Lê UTMs/click ids da query e mescla com o que já estava guardado (a primeira entrada vence). */
  function lerRastreio(search, guardado) {
    var out = {}, k, q;
    guardado = guardado || {};
    try { q = new URLSearchParams(search || ""); } catch (e) { q = null; }
    for (var i = 0; i < CAMPOS_RASTREIO.length; i++) {
      k = CAMPOS_RASTREIO[i];
      var v = guardado[k] || (q && q.get(k)) || "";
      v = String(v).slice(0, k === "fbclid" || k === "gclid" ? 512 : 200);
      if ((k === "fbclid" || k === "gclid") && v && !/^[A-Za-z0-9._~-]{1,512}$/.test(v)) v = "";
      if (v) out[k] = v;
    }
    return out;
  }
  function lerCookie(cookieStr, nome) {
    var partes = String(cookieStr || "").split(/;\s*/);
    for (var i = 0; i < partes.length; i++) {
      var j = partes[i].indexOf("=");
      if (j > 0 && partes[i].slice(0, j) === nome) {
        try { return decodeURIComponent(partes[i].slice(j + 1)); } catch (e) { return ""; }
      }
    }
    return "";
  }
  /* _fbc no formato do Meta: fb.1.<ms>.<fbclid>, quando não há cookie mas há fbclid. */
  function montarFbc(cookieFbc, fbclid, agoraMs) {
    if (cookieFbc) return cookieFbc;
    return fbclid ? "fb.1." + (agoraMs || Date.now()) + "." + fbclid : "";
  }

  function telefoneValido(t) {
    var d = String(t || "").replace(/\D/g, "");
    if (d.length === 13 && d.slice(0, 2) === "55") d = d.slice(2);
    return d.length === 11 && d[2] === "9" && d[0] !== "0" ? "+55" + d : "";
  }
  function emailValido(e) {
    e = String(e || "").trim();
    return e === "" || (e.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e));
  }

  var CONSENTIMENTO_VERSAO = "raio-x-60s-2026-12-12";
  function montarPayload(d) {
    var rt = d.rastreio || {};
    return {
      form_id: "raio-x-60s-v1",
      name: d.nome, phone: d.telefone, email: d.email || "",
      consent: true, consent_text_version: d.consent_text_version || CONSENTIMENTO_VERSAO, cookies_consent: !!d.cookies_consent,
      utm_source: rt.utm_source || "", utm_medium: rt.utm_medium || "", utm_campaign: rt.utm_campaign || "",
      utm_term: rt.utm_term || "", utm_content: rt.utm_content || "",
      gclid: rt.gclid || "", fbclid: rt.fbclid || "",
      landing_url: d.landing_url || "", referrer: d.referrer || "",
      website: d.honeypot || "", started_at: d.started_at,
      raio_x: {
        versao_regra: VERSAO_REGRA, codigo_rx: d.codigo, respostas: d.respostas,
        resultado: d.cls.resultado, criterio: d.cls.criterio,
        pontos_porta_1: d.cls.pontos_porta_1, pontos_porta_2: d.cls.pontos_porta_2,
        porte: d.cls.porte, flag_captacao: d.cls.flag_captacao
      },
      meta: { event_id: d.event_id, event_name: "Lead", fbp: d.fbp || "", fbc: d.fbc || "", event_source_url: d.landing_url || "" }
    };
  }

  var API = {
    VERSAO_REGRA: VERSAO_REGRA, WA_NUMERO: WA_NUMERO, PERGUNTAS: PERGUNTAS, RESULTADO_ROTULO: RESULTADO_ROTULO,
    CONSENTIMENTO_VERSAO: CONSENTIMENTO_VERSAO, INTAKE_URL: "https://crm.nexvita.com/api/public/leads/intake",
    validar: validar, classificar: classificar, gerarCodigoRX: gerarCodigoRX, gerarEventId: gerarEventId,
    mensagemWhatsApp: mensagemWhatsApp, urlWhatsApp: urlWhatsApp, lerRastreio: lerRastreio, lerCookie: lerCookie,
    montarFbc: montarFbc, telefoneValido: telefoneValido, emailValido: emailValido, montarPayload: montarPayload
  };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.NVRaioX = API;
})(typeof window !== "undefined" ? window : this);
