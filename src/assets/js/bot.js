/* Bitukas – puslapio personažas. Seka žymeklį, reaguoja į testų atsakymus. */
(function(){
  var bot=document.getElementById("bot"), btn=document.getElementById("bot-btn"), head=document.getElementById("bot-head"),
      eyes=document.getElementById("bot-eyes"), pl=document.getElementById("bot-pl"), pr=document.getElementById("bot-pr"),
      mouth=document.getElementById("bot-mouth"), light=document.getElementById("bot-light"),
      bubble=document.getElementById("bot-bubble"), text=document.getElementById("bot-text"),
      hideBtn=document.getElementById("bot-hide"), restore=document.getElementById("bot-restore");
  // Slaptas įėjimas į kalėdinį žaidimą (mokyklos estafetei): bet kuriame puslapyje surinkus
  // klaviatūra žodį „elfas“ (ne teksto laukelyje), atsidaro /elfas/. Svetainėje nuorodų į jį nėra.
  (function(){
    var WORD="elfas", buf="";
    document.addEventListener("keydown",function(e){
      var t=e.target, tag=t&&t.tagName;
      if(e.ctrlKey||e.altKey||e.metaKey||tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT"||(t&&t.isContentEditable)){buf="";return;}
      if(!e.key||e.key.length!==1) return;
      buf=(buf+e.key.toLowerCase()).slice(-WORD.length);
      if(buf===WORD) location.href="/elfas/";
    });
  })();
  if(!bot) return;
  // Žiemos šventės: kalėdinė kepurė ir snigimas rodomi nuo gruodžio 1 d. iki sausio 15 d. (keičiama čia)
  var d0=new Date(), WINTER=d0.getMonth()===11||(d0.getMonth()===0&&d0.getDate()<=15);
  (function(){
    if(!WINTER||!head) return;
    var NS="http://www.w3.org/2000/svg";
    function el(t,a,p){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);p.appendChild(e);return e;}
    var g=el("g",{"class":"bot-hat-g",transform:"rotate(14 72 20)"},head);
    el("path",{d:"M54 20 C57 2 72 -9 91 -5 C97 -1 95 9 91 20 Z","class":"bot-hat"},g);
    el("rect",{x:49,y:16,width:46,height:10,rx:5,"class":"bot-hat-fur"},g);
    el("circle",{cx:94,cy:-4,r:5.5,"class":"bot-hat-fur"},g);
  })();
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Lengvas snigimas: mažos snaigės ramiai krenta per puslapį. Nerodomas, jei įjungta „mažiau judesio“.
  // Poraštėje – mygtukas išjungti / įjungti; pasirinkimas įsimenamas šioje naršyklėje.
  (function(){
    if(!WINTER||reduce||!window.requestAnimationFrame) return;
    var off=false; try{off=localStorage.getItem("ip-snow-off")==="1";}catch(e){}
    var cv=null, ctx=null, flakes=[], W=0, H=0, dpr=1, last=0, color="#a9bfd6", running=false;
    var tog=document.createElement("button"); tog.type="button"; tog.className="bot-restore snow-toggle";
    function label(){tog.textContent=off?"❄️ Įjungti snigimą":"❄️ Išjungti snigimą";}
    label();
    var foot=document.querySelector("footer"); if(foot) foot.insertBefore(tog,foot.firstChild);
    function size(){
      dpr=Math.min(2,window.devicePixelRatio||1); W=innerWidth; H=innerHeight;
      cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); ctx.setTransform(dpr,0,0,dpr,0,0);
      var n=Math.max(18,Math.min(60,Math.round(W*H/26000)));
      while(flakes.length<n) flakes.push(mk(true)); flakes.length=n;
    }
    function mk(any){return {x:Math.random()*W,y:any?Math.random()*H:-6,r:1+Math.random()*2.2,v:12+Math.random()*26,a:Math.random()*6.28,s:.4+Math.random()*.8,w:6+Math.random()*14};}
    function readColor(){var c=getComputedStyle(document.documentElement).getPropertyValue("--snow").trim(); if(c) color=c;}
    function frame(ts){
      if(!running) return;
      var dt=last?Math.min(.05,(ts-last)/1000):0; last=ts;
      ctx.clearRect(0,0,W,H); ctx.fillStyle=color; ctx.globalAlpha=.75; ctx.beginPath();
      for(var i=0;i<flakes.length;i++){var f=flakes[i];
        f.y+=f.v*dt; f.a+=f.s*dt; var x=f.x+Math.sin(f.a)*f.w;
        if(f.y>H+6){flakes[i]=mk(false);continue;}
        ctx.moveTo(x+f.r,f.y); ctx.arc(x,f.y,f.r,0,6.2832);}
      ctx.fill(); requestAnimationFrame(frame);
    }
    function start(){
      if(!cv){cv=document.createElement("canvas"); cv.className="snow"; cv.setAttribute("aria-hidden","true"); document.body.appendChild(cv); ctx=cv.getContext("2d");
        window.addEventListener("resize",function(){if(running)size();});
        if(window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change",readColor);}
      cv.hidden=false; readColor(); size(); running=true; last=0; requestAnimationFrame(frame);
    }
    function stop(){running=false; if(cv){cv.hidden=true;}}
    tog.addEventListener("click",function(){off=!off; try{localStorage.setItem("ip-snow-off",off?"1":"0");}catch(e){} label(); if(off)stop(); else start();});
    if(!off) start();
  })();
  var MOUTH={neutral:"M41 61 Q50 65 59 61",happy:"M39 58 Q50 70 61 58",sad:"M41 64 Q50 57 59 64",oh:"M47 62 Q50 58 53 62 Q50 66 47 62"};
  function setMouth(k){mouth.setAttribute("d",MOUTH[k]);}
  // paslėpimas
  function setHidden(h){bot.hidden=h; restore.hidden=!h; try{localStorage.setItem("vbe-bot-hidden",h?"1":"0");}catch(e){}}
  var wasHidden=false; try{wasHidden=localStorage.getItem("vbe-bot-hidden")==="1";}catch(e){}
  setHidden(wasHidden);
  hideBtn.addEventListener("click",function(){bubble.hidden=true; setHidden(true);});
  restore.addEventListener("click",function(){setHidden(false); say("Aš vėl čia!",2200,"happy");});
  // kalbos debesėlis
  var sayT=null;
  function say(msg,ms,mood){
    text.textContent=msg; bubble.hidden=false; hideBtn.hidden=!!ms;
    if(mood){setMouth(mood);}
    clearTimeout(sayT);
    if(ms) sayT=setTimeout(function(){bubble.hidden=true; setMouth("neutral"); light.classList.remove("ok","bad");},ms);
  }
  btn.addEventListener("click",function(){
    if(!bubble.hidden&&hideBtn&&!hideBtn.hidden){bubble.hidden=true; setMouth("neutral"); return;}
    var t=document.querySelector("section.topic:not([hidden]) h2");
    var msg=t?"Labas! Aš Bitukas. Dabar skaitai „"+t.textContent+"“. Pradėk nuo langelio „Svarbiausia“, o pabaigoje išbandyk testą.":"Labas! Aš Bitukas. Pasirink klasę ir temą, o aš stebėsiu, kaip sekasi testuose.";
    say(msg,0,"happy");
  });
  // reakcija į testo atsakymus
  document.addEventListener("change",function(e){
    var inp=e.target; if(!inp.closest||!inp.closest(".q")||bot.hidden) return;
    var wrong=inp.closest("label").classList.contains("wrong");
    light.classList.remove("ok","bad"); light.classList.add(wrong?"bad":"ok");
    var good=["Puiku!","Teisingai!","Šaunu!","Taip ir yra!"], bad=["Nieko tokio – perskaityk paaiškinimą.","Beveik! Pažiūrėk, kodėl.","Ne visai. Pabandyk įsiminti paaiškinimą."];
    var arr=wrong?bad:good; say(arr[Math.floor(Math.random()*arr.length)],2200,wrong?"sad":"happy");
  });
  // akių ir galvos sekimas
  var tx=0,ty=0,cx=0,cy=0,lastMove=0;
  function aim(px,py){
    var r=btn.getBoundingClientRect(); if(!r.width) return;
    var ox=r.left+r.width/2, oy=r.top+r.height*0.45;
    var dx=px-ox, dy=py-oy, d=Math.sqrt(dx*dx+dy*dy)||1, k=Math.min(1,d/180);
    tx=dx/d*k; ty=dy/d*k; lastMove=Date.now();
  }
  window.addEventListener("pointermove",function(e){aim(e.clientX,e.clientY);},{passive:true});
  window.addEventListener("pointerdown",function(e){aim(e.clientX,e.clientY);},{passive:true});
  document.addEventListener("mouseleave",function(){tx=0;ty=0;});
  function frame(){
    var f=reduce?1:0.18; cx+=(tx-cx)*f; cy+=(ty-cy)*f;
    pl.setAttribute("cx",(38+cx*4.5).toFixed(2)); pl.setAttribute("cy",(46+cy*4.5).toFixed(2));
    pr.setAttribute("cx",(62+cx*4.5).toFixed(2)); pr.setAttribute("cy",(46+cy*4.5).toFixed(2));
    if(!reduce) head.setAttribute("transform","translate("+(cx*3).toFixed(2)+" "+(cy*2).toFixed(2)+") rotate("+(cx*9).toFixed(2)+" 50 78)");
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if(!reduce){
    (function blink(){
      setTimeout(function(){eyes.classList.add("blink"); setTimeout(function(){eyes.classList.remove("blink"); blink();},130);},2500+Math.random()*3500);
    })();
    setInterval(function(){
      if(Date.now()-lastMove>5000){ tx=(Math.random()*2-1)*0.8; ty=(Math.random()*2-1)*0.5; lastMove=Date.now()-3000; }
    },1500);
  }
})();
