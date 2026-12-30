/* NexVita (nexvita.com) — consentimento de cookies (LGPD).
   Nada de medição é carregado antes de o visitante aceitar.
   Escolha guardada em localStorage "nv_consent_v2" = "sim" | "nao". */
(function(){
  var GA_ID="G-CZ96HGER0V", KEY="nv_consent_v2", OLD_KEY="nv_consent";
  /* Mídia paga: preencher para ativar. Vazio = não carrega nada. */
  var NV_AW_ID="AW-18074257274";          /* ex.: "AW-123456789" (Google Ads, conversão "Lead formulário site") */
  var NV_AW_LABEL="jZSiCK-4rrEdEPqOvapD";       /* ex.: "AbCdEfGhIjk" (rótulo da conversão) */
  var NV_META_PIXEL_ID="1092369830292295";  /* ex.: "123456789012345" (Pixel do Meta) */
  function get(){try{return localStorage.getItem(KEY)}catch(e){return null}}
  function set(v){try{localStorage.setItem(KEY,v)}catch(e){}}
  function travarAntigo(){try{localStorage.setItem(OLD_KEY,"nao")}catch(e){}}
  function limparCookies(){
    try{
      var h=location.hostname,partes=h.split("."),doms=[""];
      if(h){doms.push(h);doms.push("."+h)}
      if(partes.length>=2){var base=partes.slice(-2).join(".");doms.push(base);doms.push("."+base)}
      var cs=String(document.cookie||"").split(/;\s*/);
      for(var i=0;i<cs.length;i++){
        var j=cs[i].indexOf("="); if(j<=0)continue;
        var n=cs[i].slice(0,j);
        if(n==="_fbp"||n==="_fbc"||n.indexOf("_ga")===0||n.indexOf("_gcl")===0){
          for(var d=0;d<doms.length;d++){
            var dm=doms[d]?"; domain="+doms[d]:"";
            document.cookie=n+"=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=/"+dm;
          }
        }
      }
    }catch(e){}
  }

  function loadGA(){
    if(window.__nvGA)return; window.__nvGA=1;
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){dataLayer.push(arguments)};
    gtag("js",new Date());
    gtag("config",GA_ID,{anonymize_ip:true});
    var s=document.createElement("script");
    s.async=true; s.src="https://www.googletagmanager.com/gtag/js?id="+GA_ID;
    document.head.appendChild(s);
    if(NV_AW_ID)gtag("config",NV_AW_ID);
    if(NV_META_PIXEL_ID&&!window.fbq){
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
      n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
      document,"script","https://connect.facebook.net/en_US/fbevents.js");
      fbq("set","autoConfig",false,NV_META_PIXEL_ID);
      fbq("init",NV_META_PIXEL_ID); fbq("track","PageView");
    }
  }

  /* Chamado pelo site.js no mesmo ponto do generate_lead (lead confirmado pelo CRM). */
  window.nvLead=function(){
    if(!window.__nvGA)return;
    if(NV_AW_ID&&NV_AW_LABEL&&window.gtag)gtag("event","conversion",{send_to:NV_AW_ID+"/"+NV_AW_LABEL});
    if(window.fbq)fbq("track","Lead");
  };

  function banner(){
    if(document.getElementById("nv-cookies"))return;
    var priv=(document.querySelector('a[href$="privacidade/"]')||{}).getAttribute
      ? document.querySelector('a[href$="privacidade/"]').getAttribute("href") : "/privacidade/";
    var b=document.createElement("div");
    b.id="nv-cookies"; b.setAttribute("role","dialog"); b.setAttribute("aria-label","Aviso de cookies");
    b.innerHTML='<p>Usamos cookies de medição (Google Analytics) e de anúncios (Google Ads e Meta) para entender o uso do site e medir nossas campanhas, só com a sua permissão. '+
      '<a href="'+priv+'">Política de privacidade</a>.</p>'+
      '<div class="nv-cookies-acoes"><button type="button" class="nv-recusar">Recusar</button>'+
      '<button type="button" class="nv-aceitar">Aceitar</button></div>';
    document.body.appendChild(b);
    b.querySelector(".nv-aceitar").onclick=function(){set("sim");b.remove();loadGA()};
    b.querySelector(".nv-recusar").onclick=function(){set("nao");limparCookies();b.remove()};
  }

  function init(){
    travarAntigo();
    var c=get();
    if(c==="sim")loadGA(); else if(c==="nao")limparCookies(); else banner();
    document.querySelectorAll("[data-cookies]").forEach(function(a){
      a.addEventListener("click",function(ev){ev.preventDefault();
        try{localStorage.removeItem(KEY)}catch(e){}
        if(window.__nvGA){location.reload();return}
        banner();});
    });
  }
  function conferir(){var c=get(),b=document.getElementById("nv-cookies");if(window.__nvGA&&c!=="sim")location.reload();else if(b&&c)b.remove()}
  window.addEventListener("storage",conferir);
  window.addEventListener("pageshow",function(ev){if(ev.persisted)conferir()});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init); else init();
})();
