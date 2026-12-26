// Studio : couleurs globales et décorations SVG (enregistrées dans le brouillon, champ "look")
(function(){
var box=document.getElementById("ykLook"),A=window.ykStudioApi,last;
if(!box||!A||!window.YKDECO)return;
function el(t,p,txt){var e=document.createElement(t);if(txt)e.textContent=txt;p.appendChild(e);return e}
function field(p,label,type,val,fn,opts){
 var w=el("label",p,label+" "),i=el(opts?"select":type==="area"?"textarea":"input",w);
 if(opts)opts.forEach(function(o){el("option",i,o).value=o});else if(type!=="area")i.type=type;
 if(type==="checkbox")i.checked=!!val;else if(val!=null)i.value=val;
 i.oninput=function(){fn(type==="checkbox"?i.checked:i.value);A.save()};return i;
}
function draw(){
 var D=A.get();if(!D)return;last=D;box.textContent="";
 var L=D.look=D.look||{};L.colors=L.colors||{};L.deco=L.deco||[];L.custom=L.custom||{};
 el("h3",box,"Couleurs de tout le site");
 [["bg","Fond"],["hbg","En-tête : fond"],["htext","En-tête : texte et icônes"],["haccent","En-tête : bordure"],["fbg","Pied : fond"],["ftext","Pied : texte et icônes"],["faccent","Pied : bordure"],["factive","Pied : bouton actif"],["card","Cartes produit"],["btn","Boutons principaux"],["badge","Badges"]].forEach(function(c){
  field(box,c[1],"color",L.colors[c[0]]||"#ffffff",function(v){L.colors[c[0]]=v});
 });
 var b=el("button",box,"Couleurs d’origine");b.type="button";b.className="yka-small";b.onclick=function(){L.colors={};A.save();draw()};
 field(box,"Événement","text",L.event,function(v){L.event=v},["","nwel","endepandans","drapo","gede","fet-me","fet-pe","valentin","black-friday"]);
 field(box,"Année du badge","number",L.year||2027,function(v){L.year=v});
 el("h3",box,"Décorations");
 YKDECO.ids.concat(Object.keys(L.custom)).forEach(function(id){
  var it=L.deco.filter(function(x){return x.id===id})[0];
  if(!it){it={id:id,on:false,slot:/bonet|kouwon|chapo|linet|moustach/.test(id)?"logo-top":/konfeti|flokon/.test(id)?"bg-float":"header-top",top:0,left:10,width:32,rotate:0,opacity:100,z:60,anim:"none",speed:3,page:"all"};}
  var d=el("details",box);var sum=el("summary",d);sum.style.cssText="padding:8px 0;cursor:pointer";
  var img=el("img",sum);img.alt="";img.style.cssText="width:44px;height:44px;vertical-align:middle;margin:0 10px;background:#ddd;border-radius:8px;padding:4px";
  var code=L.custom[id]||'<svg viewBox="0 0 48 48">'+YKDECO.shapes[id.replace("yk-svg-","")].replace("{year}",String(L.year||2027).replace(/\D/g,""))+'</svg>';
  if(code.indexOf("xmlns=")<0)code=code.replace("<svg",'<svg xmlns="http://www.w3.org/2000/svg"');
  img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(code);
  var mark=el("span",sum,(it.on?"✅ ":"")+id.replace("yk-svg-",""));
  function set(k){return function(v){it[k]=v;if(L.deco.indexOf(it)<0)L.deco.push(it)}}
  field(d,"Activer","checkbox",it.on,function(v){set("on")(v);mark.textContent=(v?"✅ ":"")+id.replace("yk-svg-","")});
  field(d,"Emplacement","text",it.slot,set("slot"),["logo-top","header-top","header-side","hero-corner","card-corner","cart-accent","bg-float"]);
  field(d,"Page","text",it.page,set("page"),["all","index","panier","checkout","coffret-cadeau"]);
  field(d,"Animation","text",it.anim,set("anim"),["none","blink","float","snow","pulse"]);
  [["top","Haut %",-100,100],["left","Gauche %",-20,100],["width","Largeur px",10,200],["rotate","Rotation",-180,180],["opacity","Opacité",0,100],["z","z-index",1,999],["speed","Durée s",1,12]].forEach(function(s){
   var i=field(d,s[1],"range",null,set(s[0]));i.min=s[2];i.max=s[3];i.value=it[s[0]];
  });
 });
 el("h3",box,"Coller un SVG personnalisé");
 var name="",code="";
 field(box,"Nom","text","",function(v){name=v});field(box,"Code <svg>","area","",function(v){code=v});
 var add=el("button",box,"Ajouter");add.type="button";add.className="yka-small";
 add.onclick=function(){
  var id="perso-"+name.toLowerCase().replace(/[^a-z0-9]+/g,"-");
  if(!name||!/^\s*<svg[\s\S]*<\/svg>\s*$/i.test(code)||code.length>20000){alert("Donnez un nom et un code <svg>…</svg> (20 000 caractères maximum).");return}
  L.custom[id]=code.trim();A.save();draw();
 };
}
setInterval(function(){if(A.get()!==last)draw()},700);
})();
