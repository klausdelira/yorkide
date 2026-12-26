// Yorkide : couleurs globales + décorations SVG (réglées dans Admin > Studio)
(function(){
var R="#c62828",G="#2e7d32",O="#f4b400",B="#0d47a1",W="#fff",K="#161616",V="#7b2ff7",P="#ec4899";
function p(c,d){return '<path fill="'+c+'" d="'+d+'"/>'}
function l(c,d){return '<path fill="none" stroke="'+c+'" stroke-width="3" stroke-linecap="round" d="'+d+'"/>'}
function o(c,x,y,r){return '<circle fill="'+c+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>'}
var star="M24 3l6 14 15 1-12 10 4 15-13-8-13 8 4-15L3 18l15-1z",heart="M24 43C-8 22 10-2 24 13C38-2 56 22 24 43z",
gift=p(R,"M8 18h32v26H8z")+p(O,"M21 18h6v26h-6zM6 14h36v7H6z")+l(O,"M24 14C10 0 8 14 24 14C40 14 38 0 24 14"),
hat=p(R,"M8 36Q14 6 40 12L34 36z")+p(W,"M5 34h34v9H5z")+o(W,41,13,5),
wire=l(G,"M0 8Q12 26 24 12T48 10"),lights=wire+o(R,8,18,4)+o(O,21,18,4)+o(B,32,21,4)+o(P,43,15,4),
ribbon=p(B,"M0 0h24L0 24z")+p(R,"M24 0h18L0 42V24z"),
bow=p(B,"M4 12l20 12L4 36zM44 12L24 24l20 12z")+o(B,24,24,5),
bolt=p(O,"M28 2L8 27h13l-3 19 22-28H27z"),spark=p(O,star),
dots=o(R,8,10,4)+o(O,30,6,3)+o(B,40,24,4)+o(G,14,32,3)+o(P,32,40,4);
var S={
"nwel-bonet":hat,"nwel-girland-liy":wire+o(R,10,22,5)+o(O,26,18,5)+o(R,40,20,5),
"nwel-sapen":p(G,"M24 2L10 20h7L6 34h36L31 20h7z")+p("#6d4c41","M20 34h8v10h-8z")+o(O,24,16,2)+o(R,18,28,3),
"nwel-boul":o(R,24,28,16)+p(O,"M19 6h10v8H19z")+l(O,"M10 28h28"),"nwel-ti-kado":gift,
"nwel-flokon":l("#7ec8ee","M24 4v40M7 14l34 20M7 34l34-20"),
"nwel-pere-noel-treno":l(K,"M4 40h34q8 0 6-8")+p(R,"M8 24h26v12H8z")+o(W,20,18,6)+p(R,"M13 15L22 3l5 12z"),
"nwel-etwal":spark,"nwel-ti-limye":lights,
"ind-kouwon":p(O,"M5 38L3 10l12 12 9-18 9 18 12-12-2 28z"),"ind-etwal-briyan":spark+l(O,"M6 6l6 6M42 6l-6 6M24 46v-6"),
"ind-fedatifis":l(R,"M24 24V4M24 24v20")+l(O,"M24 24H4M24 24h20")+l(B,"M24 24L10 10M24 24l14 14")+l(P,"M24 24l14-14M24 24L10 38"),
"ind-konfeti":dots,"ind-ve-selebrasyon":l(O,"M8 6h14l-7 16zM15 22v20M26 6h14l-7 16zM33 22v20"),
"ind-badj-ane":o(B,24,24,22)+'<text x="24" y="30" font-size="15" font-weight="bold" text-anchor="middle" fill="#fff">{year}</text>',
"drapo-ayiti":p(B,"M4 10h40v14H4z")+p(R,"M4 24h40v14H4z")+p(W,"M18 18h12v12H18z"),"drapo-riban":ribbon,
"drapo-kokade":o(B,24,24,21)+o(R,24,24,14)+o(W,24,24,7),
"gede-chapo":p(K,"M12 6h24v30H12zM2 34h44v7H2z")+p(V,"M12 27h24v7H12z"),
"gede-kran":p("#eee","M24 4C-2 4 2 32 14 34v10h20V34C46 32 50 4 24 4z")+o(K,16,22,5)+o(K,32,22,5),
"gede-bouji":p(V,"M17 18h14v28H17z")+p(O,"M24 2q9 9 0 15q-9-6 0-15z"),
"gede-linet":l(K,"M3 24a9 9 0 1 0 18 0a9 9 0 1 0-18 0M27 24a9 9 0 1 0 18 0a9 9 0 1 0-18 0M21 22h6"),
"me-fle":o(P,24,11,9)+o(P,37,21,9)+o(P,32,36,9)+o(P,16,36,9)+o(P,11,21,9)+o(O,24,25,8),
"me-ke-fle":p(P,heart)+o(W,14,18,4)+o(O,14,18,2),
"pe-moustach":p(K,"M24 22C16 14 12 34 2 24C4 42 20 38 24 29C28 38 44 42 46 24C36 34 32 14 24 22z"),
"pe-kravat":p(B,"M18 3h12l-4 8 7 26-9 9-9-9 7-26z"),"pe-papyon":bow,
"val-ke":p(R,heart),"val-doub-ke":'<g transform="scale(.7) translate(0 6)">'+p(R,heart)+'</g><g transform="translate(18 16) scale(.6)">'+p(P,heart)+'</g>',
"val-riban-kado":gift,"bf-ekle":bolt,
"bf-etiket-pousan":p(K,"M2 24L20 4h26v26L26 46z")+'<text x="27" y="33" font-size="22" text-anchor="middle" fill="#ffd600">%</text>',
"bf-flanm":p(R,"M24 2q22 24 10 40q-10 8-20 0Q2 28 18 14q0 10 6 10z")+'<text x="24" y="38" font-size="11" font-weight="bold" text-anchor="middle" fill="#fff">HOT</text>',
"ui-bonet-logo":hat,"ui-riban-kwen":ribbon,"ui-girland-header":wire+o(G,12,18,5)+o(G,36,12,5),"ui-limye-bo":lights,
"ui-kwen-kado":ribbon+bow,"ui-riban-panyen":bow,"ui-ti-etwal":spark,
"ui-sak-acha":p(P,"M9 16h30l3 30H6z")+l(K,"M17 20v-8a7 7 0 0 1 14 0v8")};
var IDS=Object.keys(S).map(function(k){return "yk-svg-"+k});
window.YKDECO={ids:IDS,shapes:S};
if(/\/admin/.test(location.pathname))return;
var prev=/[?&]ykapercu=1/.test(location.search),d={};
try{d=(JSON.parse(localStorage.getItem(prev?"ykStudioDraft":"ykStudio"))||{}).look||{}}catch(e){}
var page=location.pathname.split("/").pop().replace(".html","")||"index";
function col(v){return /^#[0-9a-f]{6}$/i.test(v||"")?v:""}
function css(sel,prop,v){return col(v)?sel+"{"+prop+":"+v+"!important}":""}
function src(it){
 var s=(d.custom||{})[it.id];
 if(!s){var b=S[it.id.replace("yk-svg-","")];if(!b)return"";s='<svg viewBox="0 0 48 48">'+b.replace("{year}",String(d.year||2027).replace(/\D/g,""))+'</svg>'}
 if(s.indexOf("xmlns=")<0)s=s.replace("<svg",'<svg xmlns="http://www.w3.org/2000/svg"');
 return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s); // en <img> : aucun script ne s'exécute
}
function n(v,def){return v===""||v==null||isNaN(v)?def:Number(v)}
function add(host,it,fixed){
 if(!host||host.querySelector(':scope>[data-ykd="'+it.id+'"]'))return;
 if(!fixed&&getComputedStyle(host).position==="static")host.style.position="relative";
 var count=it.anim==="snow"?12:1;
 var box=document.createElement("span");box.setAttribute("data-ykd",it.id);box.style.display="contents";
 for(var i=0;i<count;i++){
  var w=document.createElement("span"),m=document.createElement("img");m.alt="";m.src=src(it);
  w.style.cssText="position:"+(fixed?"fixed":"absolute")+";pointer-events:none;line-height:0;top:"+n(it.top,0)+"%;left:"+(count>1?i*8+2:n(it.left,0))+"%;width:"+n(it.width,32)+"px;z-index:"+n(it.z,60)+";opacity:"+n(it.opacity,100)/100+";transform:rotate("+n(it.rotate,0)+"deg)";
  m.style.width="100%";
  if(it.anim&&it.anim!=="none")m.style.animation="ykd-"+it.anim+" "+n(it.speed,3)*(count>1?3:1)+"s "+(it.anim==="snow"?"linear":"ease-in-out")+" "+(-i*.7)+"s infinite";
  w.appendChild(m);box.appendChild(w);
 }
 host.appendChild(box);
}
function each(q,f){document.querySelectorAll(q).forEach(f)}
function draw(){
 (d.deco||[]).forEach(function(it){
  if(!it.on||(it.page&&it.page!=="all"&&it.page!==page))return;
  var s=it.slot;
  if(s==="logo-top")each(".brand-logo-round",function(e){add(e.parentNode,it)});
  else if(s==="header-top"||s==="header-side")add(document.querySelector("header"),it);
  else if(s==="card-corner")each(".product-card",function(e){add(e,it)});
  else if(s==="cart-accent")each(".cart-badge",function(e){add(e.parentNode,it)});
  else add(document.body,it,true);
 });
}
function start(){
 var c=d.colors||{},H="html body header",F="html body footer",st=document.createElement("style");
 st.textContent=css("html body","background",c.bg)+css(H,"background",c.hbg)+css(H+","+H+" :is(a,button,i,strong,small,h1)","color",c.htext)+css(H,"border-bottom-color",c.haccent)+
 css(F,"background",c.fbg)+css(F+" :is(a,button,i,span,small)","color",c.ftext)+css(F+",.bottom-nav","border-top-color",c.faccent)+css(F+" .active,"+F+" .active *","color",c.factive)+
 css("html body .product-card","background",c.card)+css("html body :is(.product-card button,.btn-primary,.primary-btn)","background",c.btn)+css('html body [class*="badge"]',"background",c.badge)+
 "@keyframes ykd-blink{50%{filter:brightness(1.8);opacity:.35}}@keyframes ykd-float{50%{transform:translateY(-6px) rotate(6deg)}}@keyframes ykd-pulse{50%{transform:scale(1.2)}}@keyframes ykd-snow{from{transform:translateY(-10vh)}to{transform:translateY(110vh) rotate(360deg)}}@media(prefers-reduced-motion:reduce){[data-ykd] img{animation:none!important}}";
 document.head.appendChild(st);
 if(d.event)document.documentElement.setAttribute("data-event",d.event);
 draw();var t;new MutationObserver(function(){clearTimeout(t);t=setTimeout(draw,200)}).observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
