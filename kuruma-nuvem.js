/* =====================================================================
   Kuruma — adaptador de login e nuvem (versão web, fora do Claude)
   Login com a conta Google pelo Firebase Auth.
   Os dados de cada pessoa ficam em data/users/{uid}/estado no Firestore,
   que só o próprio dono da conta consegue ler e gravar (ver firestore.rules).
   ===================================================================== */
(function(){
  "use strict";
  var CHAVES_LOCAIS=["segundo-carro-app-v1","segundo-carro-app-v1-antes-da-nuvem","segundo-carro-app-v1-antes-do-perfil","zweitwagen-tour","zweitwagen-ferias-aviso","zweitwagen-pelo","zweitwagen-olhos","zweitwagen-menu","zweitwagen-modo"];
  var cfg=window.KURUMA_FIREBASE||{};
  /* sem ninguém conectado, o app não grava nada neste aparelho */
  var logado=null;
  try{ var setOrig=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ if(this===window.localStorage&&logado===false&&CHAVES_LOCAIS.indexOf(k)>=0) return; return setOrig.call(this,k,v); }; }catch(e){}
  var configurado=!!(cfg.apiKey&&!/^COLE/.test(cfg.apiKey)&&window.firebase);

  /* ---- tela de login (no estilo da abertura) ---- */
  var css=document.createElement("style");
  css.textContent='#kLogin{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:24px;background:#0b0b0b;color:#f4f4f2;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}'
   +'#kLogin .kCaixa{width:min(380px,100%);text-align:center}'
   +'#kLogin .kSol{width:132px;height:132px;margin:0 auto 18px;border-radius:50%;background:radial-gradient(circle at 50% 42%,#ff4a3d,#c8170f 72%);display:flex;align-items:center;justify-content:center;box-shadow:0 0 40px rgba(224,38,31,.35)}'
   +'#kLogin .kSol span{font:900 96px/1 "SC JP","Yu Gothic","Noto Sans JP",sans-serif;color:#f4f4f2;-webkit-text-stroke:2px #0b0b0b;transform:skewX(-7deg) translateY(3px)}'
   +'#kLogin h1{margin:0;font:28px/1 "SC Wide","Arial Black",sans-serif;letter-spacing:.16em;display:flex;justify-content:center}'
   +'#kLogin .kSol.kLogo{background:none;width:176px;height:176px;margin-bottom:6px;box-shadow:none;filter:drop-shadow(0 0 30px rgba(224,38,31,.35))}#kLogin .kSol.kLogo .kK{width:100%;height:100%;margin:0;filter:none}'
   +'#kLogin .kSol .kK{width:118%;height:118%;flex:none;margin-left:2%;filter:drop-shadow(1px 2px 2px rgba(60,0,0,.45))}'
   +'#kLogin .kPal{display:block;height:34px;background:#f4f4f2;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}'
   +'#kLogin .kBem{margin:18px 0 0;font:700 20px/1.25 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#f4f4f2}'
   +'#kLogin .kJp{margin:10px 0 0;font:900 14px/1 "SC JP",sans-serif;letter-spacing:.4em;color:#ff4a3d}'
   +'#kLogin p{color:#c9c9c4;font-size:15px;line-height:1.5;margin:10px 0 22px}'
   +'#kLogin button{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;margin:10px 0;padding:14px 18px;border-radius:14px;border:0;font:650 16px/1 system-ui,sans-serif;cursor:pointer}'
   +'#kLogin .kG{background:#fff;color:#1f1f1f}#kLogin .kM{background:#2f2f2f;color:#fff;border:1px solid #444}'
   +'#kLogin button:disabled{opacity:.6;cursor:wait}#kLogin svg{width:22px;height:22px;flex:none}'
   +'#kLogin small.kDica{margin:8px 0 0;font-size:12.5px;color:#a9a9a2}'
   +'#kLogin .kErro{color:#ff7a70;font-size:13.5px;min-height:1.2em;margin:8px 0 0}'
   +'#kLogin small{display:block;margin-top:18px;color:#8f8f88;font-size:12px;line-height:1.5}#kLogin a{color:#c9c9c4}';
  document.head.appendChild(css);
  var G='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  var M='<svg viewBox="0 0 23 23" aria-hidden="true"><path fill="#f35325" d="M1 1h10v10H1z"/><path fill="#81bc06" d="M12 1h10v10H12z"/><path fill="#05a6f0" d="M1 12h10v10H1z"/><path fill="#ffba08" d="M12 12h10v10H12z"/></svg>';
  function telaLogin(msg){ var el=document.getElementById("kLogin"); if(!el){ el=document.createElement("div"); el.id="kLogin"; (document.body||document.documentElement).appendChild(el); }
    el.innerHTML='<div class="kCaixa"><div class="kSol"><span lang="ja">車</span></div><h1 aria-label="Kuruma"><span class="kTxt">KURUMA</span></h1>'
      +'<div class="kBem">Boas-vindas ao Kuruma!</div>'
      +'<p>Que bom ter você aqui. Este é o seu planejador de compra e financiamento de carro. Entre para guardar seus dados com segurança e usar no celular e no computador.</p>'
      +(configurado? '<button class="kG" id="kGoogle" type="button">'+G+'Entrar com Google</button><small class="kDica">É só usar sua conta Google: na primeira vez, a sua conta no Kuruma é criada sozinha.</small>'
                   : '<p style="color:#f2b600">⚙️ Falta configurar o Firebase. Siga o passo 3 do arquivo LEIA-ME.</p>')
      +'<div class="kErro" id="kErro">'+(msg||"")+'</div><small>Seus dados ficam só na sua conta, separados dos de qualquer outra pessoa. <a href="privacidade.html" target="_blank" rel="noopener">Política de privacidade</a></small></div>';
    pintaLogo(el,0);
    var g=document.getElementById("kGoogle");
    if(g) g.onclick=function(){ var p=new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({prompt:"select_account"}); entrar(p); }; }
  /* a mesma logo do app: K em pincel sobre o sol e o KURUMA em pincel (desenhados pelo próprio app quando ele termina de carregar) */
  function pintaLogo(el,n){ if(!el.isConnected) return;
    if(!(window.zwKPincel&&window.zwPalavraPincel)){ if(n<60) setTimeout(function(){ pintaLogo(el,n+1); },120); return; }
    try{ var sol=el.querySelector(".kSol"), k=window.zwLogo? window.zwLogo() : window.zwKPincel(512).toDataURL("image/png");
      if(sol){ sol.innerHTML='<img class="kK" alt="" src="'+k+'">'; if(window.zwLogo) sol.classList.add("kLogo"); }
      var h=el.querySelector("h1"), pal=window.zwPalavraPincel("KURUMA",120), u=pal.toDataURL("image/png");
      if(h){ h.innerHTML='<span class="kPal" style="aspect-ratio:'+(pal.width/pal.height).toFixed(4)+';-webkit-mask-image:url('+u+');mask-image:url('+u+')"></span>'; }
    }catch(e){} }
  function tiraLogin(){ var el=document.getElementById("kLogin"); if(el) el.remove(); }
  function erroTexto(e){ var c=(e&&e.code)||""; if(c==="auth/popup-closed-by-user"||c==="auth/cancelled-popup-request") return "Login cancelado.";
    if(c==="auth/account-exists-with-different-credential") return "Esse e-mail já entrou pelo outro botão. Use o mesmo de antes.";
    if(c==="auth/unauthorized-domain") return "Este endereço ainda não foi autorizado no Firebase (passo 5 do LEIA-ME).";
    if(c==="auth/operation-not-allowed") return "Esse tipo de login ainda não foi ativado no Firebase (passo 2 do LEIA-ME).";
    if(c==="auth/network-request-failed") return "Sem internet. Conecte e tente de novo.";
    return "Não deu para entrar ("+(c||"erro")+"). Tente de novo."; }
  function entrar(prov){ var b=document.querySelectorAll("#kLogin button"); for(var i=0;i<b.length;i++) b[i].disabled=true;
    firebase.auth().signInWithPopup(prov).catch(function(e){
      if(e&&(e.code==="auth/popup-blocked"||e.code==="auth/operation-not-supported-in-this-environment")) return firebase.auth().signInWithRedirect(prov);
      var er=document.getElementById("kErro"); if(er) er.textContent=erroTexto(e); for(var i=0;i<b.length;i++) b[i].disabled=false; }); }

  if(!configurado){ document.addEventListener("DOMContentLoaded",function(){ telaLogin(); }); window.claude={use:function(){ return new Promise(function(){}); }}; return; }

  firebase.initializeApp(cfg);
  var auth=firebase.auth(), fs=firebase.firestore();
  try{ fs.enablePersistence({synchronizeTabs:true}).catch(function(){}); }catch(e){}
  var resolver, userP=new Promise(function(r){ resolver=r; });
  auth.getRedirectResult().catch(function(e){ telaLogin(erroTexto(e)); });

  /* sem login: mostra a tela; outra pessoa no mesmo aparelho: limpa os dados locais antes de abrir */
  auth.onAuthStateChanged(function(u){
    if(!u){ logado=false; try{ CHAVES_LOCAIS.forEach(function(k){ localStorage.removeItem(k); }); }catch(e){} var mostra=function(){ telaLogin(); }; if(document.body) mostra(); else document.addEventListener("DOMContentLoaded",mostra); return; }
    var antes=null; try{ antes=localStorage.getItem("kuruma-uid"); }catch(e){}
    if(antes&&antes!==u.uid){ try{ CHAVES_LOCAIS.forEach(function(k){ localStorage.removeItem(k); }); localStorage.setItem("kuruma-uid",u.uid); }catch(e){} location.reload(); return; }
    try{ localStorage.setItem("kuruma-uid",u.uid); }catch(e){}
    logado=true; tiraLogin(); resolver(u); ligaBotoesConta(u); mostraPerfil(u); });

  var dono=function(u){ return !!(cfg.donoEmail&&u.email&&u.email.toLowerCase()===String(cfg.donoEmail).toLowerCase()); };
  /* o app pede "user" e "db" como pediria ao Claude; aqui respondemos com o Firebase */
  window.claude={use:function(nome){ return userP.then(function(u){
    if(nome==="user") return Object.freeze({ id:function(){ return Promise.resolve(u.uid); }, isOwner:function(){ return Promise.resolve(dono(u)); },
      canEdit:function(){ return Promise.resolve(true); }, me:function(){ return Promise.resolve({id:u.uid,name:u.displayName||""}); } });
    if(nome==="db") return Object.freeze({ doc:function(caminho){ var ref=fs.doc(caminho);
      return { onSnapshot:function(ok,err){ return ref.onSnapshot(function(s){ ok({exists:s.exists, metadata:{fromCache:s.metadata.fromCache}, data:function(){ return s.data(); }}); }, err); },
               set:function(v){ return ref.set(v); }, delete:function(){ return ref.delete(); } }; } });
    if(nome==="assets") return Object.freeze({ upload:function(blob){ return fotoGuardar(u,blob); }, delete:function(id){ delete FOTOS[id]; return fs.doc("data/users/"+u.uid+"/"+id).delete(); } });
    return null; }); }};

  /* ---- fotos dos carros: cada foto é um documento próprio no Firestore (data/users/{uid}/f…),
     comprimida para caber no limite das regras. O app pede a imagem por window.kurumaFoto(id). ---- */
  var FOTOS={}, BUSCANDO={}, VAZIO="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", redesenho=null;
  function redesenha(){ clearTimeout(redesenho); redesenho=setTimeout(function(){ try{ window.zwRender&&window.zwRender(); }catch(e){} },120); }
  /* enquanto a foto não chega, devolve um marcador próprio dela; quando chega, troca em todas as <img> que já estão na tela */
  function pega(id){ if(FOTOS[id]) return Promise.resolve(FOTOS[id]); if(BUSCANDO[id]) return BUSCANDO[id];
    BUSCANDO[id]=userP.then(function(u){ return fs.doc("data/users/"+u.uid+"/"+id).get(); })
      .then(function(d){ var v=d.exists&&d.data().dados; if(v){ FOTOS[id]=v; troca(id,v); redesenha(); } else delete BUSCANDO[id]; return v||""; })
      .catch(function(){ delete BUSCANDO[id]; return ""; });
    return BUSCANDO[id]; }
  function troca(id,v){ var m=VAZIO+"#"+id, im=document.querySelectorAll("img"); for(var i=0;i<im.length;i++){ if(im[i].getAttribute("src")===m) im[i].src=v; } }
  window.kurumaFotoPega=function(id){ return id? pega(id) : Promise.resolve(""); };
  window.kurumaFoto=function(id){ if(!id) return ""; if(FOTOS[id]) return FOTOS[id]; pega(id); return VAZIO+"#"+id; };
  function lerImagem(blob){ return new Promise(function(ok,er){ var url=URL.createObjectURL(blob), img=new Image();
    img.onload=function(){ URL.revokeObjectURL(url); ok(img); }; img.onerror=function(e){ URL.revokeObjectURL(url); er(e); }; img.src=url; }); }
  function comprimir(img){ var lado=1100, q=.85, out="";
    for(var volta=0; volta<10; volta++){ var k=Math.min(1,lado/Math.max(img.naturalWidth,img.naturalHeight)), cv=document.createElement("canvas");
      cv.width=Math.max(1,Math.round(img.naturalWidth*k)); cv.height=Math.max(1,Math.round(img.naturalHeight*k)); cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
      out=cv.toDataURL("image/webp",q); if(out.indexOf("data:image/webp")!==0) out=cv.toDataURL("image/png");
      if(out.length<280000) return out; lado=Math.round(lado*.8); q=Math.max(.6,q-.05); }
    return out; }
  function fotoGuardar(u,blob){ return lerImagem(blob).then(function(img){ var dado=comprimir(img);
      if(dado.length>=290000) throw {code:"quota_or_state"};
      var id="f"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
      return fs.doc("data/users/"+u.uid+"/"+id).set({dados:dado, v:1}).then(function(){ FOTOS[id]=dado; return {id:id}; }); }); }

  /* ---- quem está conectado: nome e foto da conta Google no fim da barra lateral (e no "Mais" do celular) ---- */
  var cssP=document.createElement("style");
  cssP.textContent='.kPerfil{display:flex;align-items:center;gap:10px;margin-top:12px;padding:10px;border:1px solid var(--border);border-radius:12px;background:var(--surface-2,rgba(127,127,127,.06));color:var(--text)}'
   +'.kPerfil img,.kPerfil .kIni{width:36px;height:36px;border-radius:50%;flex:none;object-fit:cover;box-shadow:0 0 0 2px #d4211b}'
   +'.kPerfil .kIni{display:flex;align-items:center;justify-content:center;background:#d4211b;color:#fff;font:700 16px/1 system-ui,sans-serif}'
   +'.kPerfil .kTx{min-width:0;flex:1;display:flex;flex-direction:column;gap:1px}.kPerfil .kTx b{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
   +'.kPerfil .kTx small{font-size:11.5px;color:var(--text-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
   +'.kPerfil .kSair2{border:0;background:none;color:var(--text-3);cursor:pointer;font-size:12px;padding:4px;text-decoration:underline}';
  document.head.appendChild(cssP);
  function cartaoPerfil(u){ var d=document.createElement("div"); d.className="kPerfil"; d.setAttribute("aria-label","Conta conectada");
    var nome=u.displayName||(u.email||"").split("@")[0]||"Sua conta", ini=(nome.trim()[0]||"?").toUpperCase();
    if(u.photoURL){ var im=document.createElement("img"); im.alt=""; im.referrerPolicy="no-referrer"; im.src=u.photoURL;
      im.onerror=function(){ var s=document.createElement("span"); s.className="kIni"; s.textContent=ini; im.replaceWith(s); }; d.appendChild(im); }
    else { var s=document.createElement("span"); s.className="kIni"; s.textContent=ini; d.appendChild(s); }
    var tx=document.createElement("div"); tx.className="kTx"; var b=document.createElement("b"); b.textContent=nome; var sm=document.createElement("small"); sm.textContent=u.email||"Conectado"; tx.appendChild(b); tx.appendChild(sm); d.appendChild(tx);
    var sair=document.createElement("button"); sair.type="button"; sair.className="kSair2"; sair.textContent="Sair"; sair.title="Sair da conta";
    sair.onclick=function(){ try{ CHAVES_LOCAIS.forEach(function(k){ localStorage.removeItem(k); }); }catch(e){} auth.signOut().then(function(){ location.reload(); }); };
    d.appendChild(sair); return d; }
  function mostraPerfil(u){ var n=0, t=setInterval(function(){ n++; var f=document.querySelector(".side-foot"), sh=document.getElementById("sheet");
      if(f&&!document.getElementById("kPerfilSide")){ var c=cartaoPerfil(u); c.id="kPerfilSide"; f.appendChild(c); }
      if(sh&&!document.getElementById("kPerfilSheet")){ var c2=cartaoPerfil(u); c2.id="kPerfilSheet"; sh.appendChild(c2); }
      if((document.getElementById("kPerfilSide")&&document.getElementById("kPerfilSheet"))||n>60) clearInterval(t); },250); }

  /* ---- Dados: sair da conta e apagar a conta ---- */
  function ligaBotoesConta(u){ var t=setInterval(function(){ var c=document.getElementById("perfilCard"); if(!c||document.getElementById("kConta")) return; clearInterval(t);
      var d=document.createElement("div"); d.id="kConta"; d.className="row"; d.style.cssText="gap:6px;margin-top:10px;flex-wrap:wrap;align-items:center";
      d.innerHTML='<span class="small muted">Conectado como <b></b></span><button type="button" class="btn sm" id="kSair">Sair da conta</button><button type="button" class="btn sm" id="kApagar">Apagar minha conta</button><span class="small muted" id="kMsg"></span>';
      d.querySelector("b").textContent=u.email||u.displayName||"sua conta"; c.appendChild(d);
      document.getElementById("kSair").onclick=function(){ try{ CHAVES_LOCAIS.forEach(function(k){ localStorage.removeItem(k); }); }catch(e){} auth.signOut().then(function(){ location.reload(); }); };
      var ap=document.getElementById("kApagar");
      ap.onclick=function(){ if(!ap.dataset.conf){ ap.dataset.conf="1"; ap.textContent="Confirmar: apagar tudo para sempre?"; ap.classList.add("pri"); document.getElementById("kMsg").textContent="Seus dados e sua conta no Kuruma serão apagados. Não dá para desfazer."; setTimeout(function(){ delete ap.dataset.conf; ap.textContent="Apagar minha conta"; ap.classList.remove("pri"); document.getElementById("kMsg").textContent=""; },6000); return; }
        ap.disabled=true; fs.collection("data/users/"+u.uid).get().then(function(q){ return Promise.all(q.docs.map(function(d){ return d.ref.delete(); })); }).catch(function(){}).then(function(){ return u.delete(); })
          .then(function(){ try{ CHAVES_LOCAIS.concat(["kuruma-uid"]).forEach(function(k){ localStorage.removeItem(k); }); }catch(e){} location.reload(); })
          .catch(function(e){ ap.disabled=false; document.getElementById("kMsg").textContent= e&&e.code==="auth/requires-recent-login"? "Por segurança, saia, entre de novo e repita." : "Não deu para apagar agora. Tente de novo."; }); }; },1500); }
})();
