import './wish-tree-tags.mjs?v=flight1';
import { getNickname, formatNickname } from "./recipient.mjs";
import { gesture, photos, bus } from './store.js';
import { setSceneTheme } from './main.js';

// 可编辑内容集中在 gift-settings.json；不修改原手势识别或训练数据。
const defaults = { letterTitle:'把一点星光，送给你', letterParagraphs:['愿你平安喜乐，愿每一天都有值得期待的小事。','这棵树、这些照片和音乐，是送给你的一点心意。圣诞快乐。'], signature:'送你一树星光 · 2026', defaultWish:'愿我们都平安喜乐，得偿所愿。' };
let settings = defaults, settingsRevision=0;
if(window.__XMAS_GIFT__)settings={...defaults,...window.__XMAS_GIFT__.settings};
else fetch('./gift-settings.json').then(r=>{if(!r.ok)throw Error('settings');return r.json()}).then(s=>{if(settingsRevision===0){settings={...defaults,...s};refreshLetter()}}).catch(()=>{});
const shell = document.createElement('div');shell.className='extra-shell';shell.hidden=true;
shell.innerHTML = `
<canvas class="extra-effects" aria-hidden="true"></canvas>
<div class="extra-firework-message" aria-live="polite"><small>FOR YOU · MERRY CHRISTMAS</small><strong></strong></div>
<div class="extra-wish-backdrop" hidden></div><canvas class="extra-wish-canvas" aria-hidden="true"></canvas>
<div class="extra-menu"><button class="extra-toggle icon-btn icon-btn--wide" aria-expanded="false" aria-controls="extra-menu-panel"><span aria-hidden="true">✧</span><span>惊喜</span></button>
<div class="extra-menu-panel" id="extra-menu-panel" hidden><h2>一份圣诞心意</h2>
<button data-action="letter">读一封圣诞信</button>
<label>圣诞树配色<select aria-label="圣诞树配色"><option value="ice">冰蓝星河</option><option value="gold">暖金烛光</option><option value="pink">粉紫梦境</option></select></label>
<button data-action="snow" aria-pressed="true">飘雪　开启</button><button data-action="wish">写下一个愿望</button>
<p class="extra-help">双手同时张开，保持片刻，也能点亮烟花。<br>收回双手后可再次触发。</p>
<div class="extra-status" role="status" aria-live="polite"></div></div></div>
<div class="extra-wish-note" hidden><small>写在星光里的愿望</small><span></span></div>
<dialog class="extra-dialog" id="extra-letter" aria-labelledby="extra-letter-title"><button class="extra-close" aria-label="关闭信件">×</button><div class="extra-eyebrow">A little gift for you</div><h2 id="extra-letter-title"></h2><div class="extra-letter-body"></div><p class="extra-signature"></p></dialog>
<dialog class="extra-dialog" id="extra-wish" aria-labelledby="extra-wish-title"><button class="extra-close" aria-label="关闭愿望">×</button><div class="extra-eyebrow">Leave a wish in the stars</div><h2 id="extra-wish-title">写下一个小小的愿望</h2><form><label for="extra-wish-input">愿望会化成星光，留在树旁。</label><textarea id="extra-wish-input" maxlength="48" placeholder="愿你平安喜乐，所愿皆可期。" required></textarea><div style="font-size:11px;color:#c0b79f">最多 48 字 · 保存在当前浏览器</div><button class="extra-send" type="submit">让愿望化作星光 ↗</button></form></dialog>`;
document.body.appendChild(shell);
const menuRoot=shell.querySelector('.extra-menu');
const $=q=>shell.querySelector(q)||menuRoot.querySelector(q), status=$('.extra-status');
const dialogs=[...shell.querySelectorAll('dialog')];
const experience=document.getElementById('experience');
const letter=$('#extra-letter'), wish=$('#extra-wish');
let savedFocus=null,snowing=window.__XMAS_GIFT__?.snow??true,started=false,chosenTheme=window.__XMAS_GIFT__?.theme||'ice';
const input=$('textarea'),wishNote=$('.extra-wish-note');
function tell(text){status.textContent=text}
function refreshLetter(){
 $('#extra-letter-title').textContent=formatNickname(settings.letterTitle);
 const body=$('.extra-letter-body');body.replaceChildren();
 for(const text of [`${getNickname()}：`,...(Array.isArray(settings.letterParagraphs)?settings.letterParagraphs:defaults.letterParagraphs)]) {const p=document.createElement('p');p.textContent=formatNickname(text);body.appendChild(p)}
 $('.extra-signature').textContent=formatNickname(settings.signature);
}
refreshLetter();
bus.on('recipient:changed',()=>{
 refreshLetter();
 fireworkMessage.querySelector('strong').textContent=`${getNickname()}，圣诞快乐`;
 const savedWish=readWish();if(savedWish&&!wishDots.length)showWish(savedWish);
});
function modal(dialog){setMenu(false);bus.emit('photo:close');savedFocus=document.activeElement;gesture.extraModalOpen=true;dialog.showModal()}
for(const d of dialogs){d.querySelector('.extra-close').addEventListener('click',()=>d.close());d.addEventListener('click',e=>{if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()}});d.addEventListener('close',()=>{gesture.extraModalOpen=false;savedFocus?.focus()})}
const menuPanel=$('.extra-menu-panel'),menuToggle=$('.extra-toggle');
const hasPopover=typeof menuPanel.showPopover==='function';
if(hasPopover)menuPanel.setAttribute('popover','auto');
function setMenu(open){
 if(open){const box=menuToggle.getBoundingClientRect();menuPanel.style.top=`${box.bottom+12}px`;menuPanel.style.left=`${box.left}px`;menuPanel.style.right='auto';menuPanel.hidden=false;if(hasPopover&&!menuPanel.matches(':popover-open'))menuPanel.showPopover();}
 else{if(hasPopover&&menuPanel.matches(':popover-open'))menuPanel.hidePopover();menuPanel.hidden=true;}
 menuToggle.setAttribute('aria-expanded',String(open));
}
menuToggle.addEventListener('click',()=>setMenu(menuPanel.hidden));
if(hasPopover)menuPanel.addEventListener('toggle',e=>{if(e.newState==='closed'){menuPanel.hidden=true;menuToggle.setAttribute('aria-expanded','false')}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
document.addEventListener('click',e=>{if(!menuRoot.contains(e.target)&&!menuPanel.contains(e.target)&&!menuPanel.hidden)setMenu(false)});
addEventListener('resize',()=>{if(!menuPanel.hidden)setMenu(false)});
$('[data-action="letter"]').addEventListener('click',()=>modal(letter));
$('[data-action="wish"]').addEventListener('click',()=>{input.value=readWish()||formatNickname(settings.defaultWish);modal(wish)});
function wishStorageKey(){return 'xmas-personal-wish-v1:'+ (window.__XMAS_GIFT_ID__||window.__XMAS_DRAFT_ID__||'default')}
function readWish(){try{return localStorage.getItem(wishStorageKey())||''}catch{return ''}}
function showWish(text){wishNote.hidden=false;wishNote.querySelector('span').textContent=formatNickname(text)}
const oldWish=readWish();if(oldWish)showWish(oldWish);else if(window.__XMAS_GIFT__&&settings.defaultWish)showWish(settings.defaultWish);
$('form').addEventListener('submit',e=>{e.preventDefault();const text=input.value.trim();if(!text){input.focus();return}try{localStorage.setItem(wishStorageKey(),text)}catch{}wish.close();bus.emit('wish:begin',text);animateWish(text);bus.emit('gift:changed');tell('愿望已写进星光里。')});
$('select').addEventListener('change',e=>{chosenTheme=e.target.value;setSceneTheme(chosenTheme);bus.emit('gift:changed');tell(`已切换为${e.target.selectedOptions[0].textContent}`)});
$('[data-action="snow"]').addEventListener('click',e=>{snowing=!snowing;bus.emit('gift:changed');e.currentTarget.textContent=`飘雪　${snowing?'开启':'关闭'}`;e.currentTarget.setAttribute('aria-pressed',String(snowing))});
const canvas=$('.extra-effects'),ctx=canvas.getContext('2d');
const wishCanvas=$('.extra-wish-canvas'),wishCtx=wishCanvas.getContext('2d'),wishBackdrop=$('.extra-wish-backdrop');
const fireworkMessage=$('.extra-firework-message');
let W=0,H=0,dpr=1,lastTime=0,bursts=[],rockets=[],wishDots=[],wishStarted=0,wishText='',fireworkAt=-Infinity,fireworkTextAt=-Infinity,fireworkTextFinished=false,flashes=[];
const colors=['#ffe3a1','#fff9e2','#c1efff','#ffb6d9','#c4b5fd'];
const snow=Array.from({length:260},(_,i)=>({x:Math.random(),y:Math.random(),r:i<45?3+Math.random()*2:1.2+Math.random()*2.1,speed:.035+Math.random()*.055,phase:Math.random()*6.28,flake:i<45}));
function resize(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2);for(const c of [canvas,wishCanvas]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);c.getContext('2d')?.setTransform(dpr,0,0,dpr,0,0)}if(wishDots.length)animateWish(wishText)}
addEventListener('resize',resize);resize();
function explode(x,y,color='#f5cc7c'){
 if(!Number.isFinite(fireworkTextAt)){fireworkTextAt=performance.now();fireworkMessage.style.opacity='1';fireworkMessage.classList.add('is-visible');}
 flashes.push({x,y,age:0,color});
 // 球形散布与长尾下垂，避免规则的同心圆和硬直线。
 for(let i=0;i<230;i++){
  const angle=Math.random()*Math.PI*2,depth=Math.acos(Math.random()*2-1),speed=170+Math.random()*130;
  bursts.push({ox:x,oy:y,vx:Math.cos(angle)*Math.sin(depth)*speed,vy:Math.sin(angle)*Math.sin(depth)*speed*.9,
   life:3.1+Math.random()*1.6,age:0,color:Math.random()<.22?'#fff3d8':color,size:.65+Math.random()*1.1,seed:Math.random()*8,history:[]});
 }
}
function fireworks(){
 if(!started||!ctx)return;const now=performance.now();if(now-fireworkAt<7000)return;
 fireworkAt=now;fireworkTextAt=-Infinity;fireworkTextFinished=false;bursts=[];rockets=[];flashes=[];
 const arrangements=[{x:.28,y:.32,delay:0,color:'#f4ca79'},{x:.72,y:.3,delay:450,color:'#e6c4d2'},{x:.5,y:.18,delay:950,color:'#fff0cc'}];
 fireworkMessage.querySelector('strong').textContent=`${getNickname()}，圣诞快乐`;
 // 第一朵立即绽放，同步显示文字；后续保留原花型和短升空尾迹。
 arrangements.forEach((p,index)=>{
  const x=W*p.x,target=H*p.y;
  if(index===0)explode(x,target,p.color);
  else rockets.push({x,y:target+Math.min(120,H*.15),target,launch:now+p.delay*.5,color:p.color});
 });
 tell('圣诞快乐，愿你的日子闪闪发光。');
}
let handSince=null,handLatched=false,lastFire=-Infinity;
export function shouldFireBothHands(state,time){
 const open=state.handPresent&&state.handCount>=2&&state.openness>.68&&!state.ok&&!state.pinch;
 if(!open){handSince=null;handLatched=false;return false}
 if(handSince===null)handSince=time;
 if(!handLatched&&time-handSince>=650&&time-lastFire>3500){handLatched=true;lastFire=time;return true}
 return false;
}
function animateWish(text){
 text=formatNickname(text);
 wishText=text;wishStarted=performance.now();wishDots=[];wishNote.hidden=true;
 const mask=document.createElement('canvas');mask.width=Math.max(200,Math.min(1000,W*.7));
 const chars=Array.from(text),font=Math.max(28,Math.min(52,W*.032)),perLine=Math.max(6,Math.floor((mask.width-50)/(font*1.12))),rows=[];
 for(let i=0;i<chars.length;i+=perLine)rows.push(chars.slice(i,i+perLine).join(''));
 const lineHeight=font*1.65;mask.height=Math.ceil(rows.length*lineHeight+40);
 const c=mask.getContext('2d');if(!c||!wishCtx){showWish(text);return}
 c.font=`500 ${font}px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';
 rows.forEach((line,i)=>{const letters=Array.from(line),advance=font*1.12,start=mask.width/2-(letters.length-1)*advance/2;letters.forEach((char,j)=>c.fillText(char,start+j*advance,20+lineHeight*(i+.5)))});
 const pixels=c.getImageData(0,0,mask.width,mask.height).data,ox=(W-mask.width)/2,oy=(H-mask.height)/2;
 for(let y=0;y<mask.height;y+=2.7)for(let x=0;x<mask.width;x+=2.7)if(pixels[(Math.floor(y)*mask.width+Math.floor(x))*4+3]>80)wishDots.push({sx:W/2+(Math.random()-.5)*W,sy:H/2+(Math.random()-.5)*H,tx:ox+x+(Math.random()-.5)*.55,ty:oy+y+(Math.random()-.5)*.55,dx:(Math.random()-.5)*90,dy:(Math.random()-.5)*90});
 wishBackdrop.hidden=false;wishBackdrop.style.opacity='1';wishBackdrop.style.width=`${mask.width+60}px`;wishBackdrop.style.height=`${mask.height+50}px`;
 if(!wishDots.length){wishBackdrop.hidden=true;bus.emit('wish:finished')}
}
function frame(time){
 requestAnimationFrame(frame);if(!started||!ctx||document.hidden){lastTime=time;return}
 const dt=Math.min((time-(lastTime||time))/1000,.05);lastTime=time;ctx.clearRect(0,0,W,H);wishCtx?.clearRect(0,0,W,H);
 if(snowing){
  ctx.fillStyle='#f5fbff';ctx.strokeStyle='#f5fbff';
  for(const s of snow){
   s.y=(s.y+dt*s.speed)%1;const x=s.x*W+Math.sin(time*.00055+s.phase)*(s.flake?30:18),y=s.y*H;
   ctx.globalAlpha=s.flake?.85:.5+.35*(.5+.5*Math.sin(time*.0007+s.phase));
   if(s.flake){
    ctx.save();ctx.translate(x,y);ctx.rotate(time*.00015+s.phase);ctx.lineWidth=1.15;
    ctx.beginPath();for(let arm=0;arm<6;arm++){const angle=arm*Math.PI/3,dx=Math.cos(angle),dy=Math.sin(angle);ctx.moveTo(0,0);ctx.lineTo(dx*s.r*1.7,dy*s.r*1.7);for(const dir of [-1,1]){const branch=angle+dir*Math.PI/3;ctx.moveTo(dx*s.r,dy*s.r);ctx.lineTo(dx*s.r-Math.cos(branch)*s.r*.55,dy*s.r-Math.sin(branch)*s.r*.55)}}ctx.stroke();ctx.restore();
   }else{ctx.beginPath();ctx.arc(x,y,s.r,0,Math.PI*2);ctx.fill()}
  }
 }
 ctx.globalAlpha=1;
 if(!gesture.extraModalOpen&&!wishDots.length&&shouldFireBothHands(gesture,time))fireworks();
 rockets=rockets.filter(r=>{
  if(time<r.launch)return true;const old=r.y;r.y-=dt*620;
  ctx.save();ctx.globalAlpha=.9;ctx.strokeStyle=r.color;ctx.lineWidth=1.6;ctx.shadowColor=r.color;ctx.shadowBlur=10;
  ctx.beginPath();ctx.moveTo(r.x,old+22);ctx.lineTo(r.x,r.y);ctx.stroke();ctx.restore();
  if(r.y<=r.target){explode(r.x,r.target,r.color);return false}return true;
 });
 ctx.save();ctx.globalCompositeOperation='lighter';
 flashes=flashes.filter(f=>{f.age+=dt;if(f.age>.65)return false;
  const radius=12+f.age*95,g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,radius);
  g.addColorStop(0,'rgba(255,249,224,.7)');g.addColorStop(.15,'rgba(255,218,157,.22)');g.addColorStop(1,'rgba(255,214,145,0)');
  ctx.globalAlpha=Math.pow(1-f.age/.65,2);ctx.fillStyle=g;ctx.fillRect(f.x-radius,f.y-radius,radius*2,radius*2);return true;
 });
 bursts=bursts.filter(p=>{
  p.age+=dt;if(p.age>=p.life)return false;
  const drag=.95,motion=(1-Math.exp(-drag*p.age))/drag,x=p.ox+p.vx*motion,y=p.oy+p.vy*motion+30*p.age*p.age;
  p.history.push([x,y]);if(p.history.length>12)p.history.shift();
  const fade=Math.pow(Math.max(0,1-p.age/p.life),.65);
  ctx.strokeStyle=p.color;ctx.fillStyle=p.color;
  for(let i=1;i<p.history.length;i++){
   const a=p.history[i-1],b=p.history[i];ctx.globalAlpha=fade*(i/p.history.length)*.62;ctx.lineWidth=p.size*(.25+i/p.history.length*.6);
   ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  }
  ctx.globalAlpha=fade*(.65+.35*Math.pow(Math.sin(p.age*13+p.seed),2));ctx.beginPath();ctx.arc(x,y,p.size,0,Math.PI*2);ctx.fill();
  if(p.age>1&&Math.sin(p.age*22+p.seed)>.96){ctx.globalAlpha=fade*.7;ctx.fillRect(x-1.4,y-1.4,2.8,2.8)}
  return true;
 });ctx.restore();
 if(wishDots.length&&wishCtx){
  const age=(time-wishStarted)/1000,arrive=Math.min(1,age/1.3),leave=Math.max(0,Math.min(1,(age-7.3)/1.2));
  const easing=arrive*arrive*(3-2*arrive);wishCtx.fillStyle='#ffe4ab';wishCtx.globalAlpha=1-leave;
  for(const p of wishDots){const x=p.sx+(p.tx-p.sx)*easing+p.dx*leave,y=p.sy+(p.ty-p.sy)*easing+p.dy*leave;wishCtx.fillRect(x,y,1.55,1.55)}
  wishCtx.globalAlpha=1;wishBackdrop.style.opacity=String(1-leave);
  if(age>8.5){wishDots=[];wishBackdrop.hidden=true;wishNote.hidden=true;bus.emit('wish:finished')}
 }
 // 祝福使用独立文字层，始终与整段烟花同时出现，不受愿望粒子数量影响。
 const burstRemaining=bursts.reduce((max,p)=>Math.max(max,p.life-p.age),0);
 const rocketRemaining=rockets.reduce((max,r)=>Math.max(max,Math.max(0,(r.launch-time)/1000)+Math.max(0,(r.y-r.target)/620)+4.7),0);
 const remaining=Math.max(burstRemaining,rocketRemaining);
 // 提前三秒退场；锁住退场状态，后续烟花绽放不会让文字重新出现。
 if(Number.isFinite(fireworkTextAt)&&remaining<=3)fireworkTextFinished=true;
 const textOpacity=fireworkTextFinished?0:Math.min(1,Math.max(0,(remaining-3)/.35));
 fireworkMessage.style.opacity=String(textOpacity);
 fireworkMessage.classList.toggle('is-visible',Number.isFinite(fireworkTextAt)&&textOpacity>0);
 ctx.globalAlpha=1;

}
requestAnimationFrame(frame);
function enter(){if(started)return;started=true;shell.hidden=false;
 const card=document.getElementById('dedication');
 if(card&&!document.getElementById('dedication-group')){
  const group=document.createElement('section');group.id='dedication-group';group.className='dedication-group';group.setAttribute('aria-label','圣诞祝福与惊喜');
  experience.appendChild(group);group.append(menuRoot,card);
 }
 lastTime=0;setSceneTheme(chosenTheme);$('select').value=chosenTheme;$('[data-action="snow"]').textContent=`飘雪　${snowing?'开启':'关闭'}`;$('[data-action="snow"]').setAttribute('aria-pressed',String(snowing));tell('欢迎拆开这份圣诞礼物。')}
bus.on('scene:ready',enter);
// 不覆盖原摄像头按钮，保留原来的授权与模型加载流程。
for(const id of ['start-camera','start-demo'])document.getElementById(id)?.addEventListener('click',()=>document.dispatchEvent(new Event('xmas:music-play')),{capture:true});
new MutationObserver(()=>{
 const cinema=experience.classList.contains('is-cinema');
 menuRoot.hidden=cinema;if(cinema)setMenu(false);
}).observe(experience,{attributes:true,attributeFilter:['class']});
addEventListener('pagehide',()=>{bursts=[];rockets=[]});

export function getGiftSettings(){return {settings:{...structuredClone(settings),defaultWish:readWish()||settings.defaultWish,scatterPhotoSize:gesture.scatterPhotoSize||1.5},theme:chosenTheme,snow:snowing};}
bus.on('gift:settings',value=>{settingsRevision++;settings={...defaults,...value};refreshLetter();showWish(readWish()||settings.defaultWish)});
bus.on('gift:preferences',value=>{if(['ice','gold','pink'].includes(value.theme)){chosenTheme=value.theme;setSceneTheme(chosenTheme);$('select').value=chosenTheme;}snowing=Boolean(value.snow);const button=$('[data-action="snow"]');button.textContent=`飘雪　${snowing?'开启':'关闭'}`;button.setAttribute('aria-pressed',String(snowing));});

// 信封外观与就地编辑独立加载，不影响原手势循环。
import('./letter-envelope.mjs').catch(error=>console.error('Letter envelope failed to load',error));

// 许愿吊牌只作用于愿望弹窗。
const wishStyle=document.createElement('link');wishStyle.rel='stylesheet';wishStyle.href=new URL('./wish-tag.css',import.meta.url).href;document.head.appendChild(wishStyle);
wish.querySelector('h2').textContent='把愿望交给星光';wish.querySelector('label').textContent='写下心愿，挂在这一树星光里。';wish.querySelector('.extra-send').textContent='✧ 挂上我的愿望';

bus.on('wish:collection',list=>{settingsRevision++;settings={...settings,wishTags:list}});


bus.on('photo:size',size=>{settings.scatterPhotoSize=size});
