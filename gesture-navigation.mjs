import {gesture,bus} from './store.js';
export function palmTurn(x){return Math.abs(x-.5)<.13?0:Math.sign(x-.5)*Math.min(1.15,(Math.abs(x-.5)-.13)*3.2)}
export function isScissors(lm){if(!lm||lm.length<21)return false;const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);const up=(tip,pip)=>d(lm[tip],lm[0])>d(lm[pip],lm[0])*1.15;return up(8,6)&&up(12,10)&&!up(16,14)&&!up(20,18)&&d(lm[8],lm[12])>d(lm[5],lm[17])*.28}
export function createHold(ms=600){let since=null,latch=false;return (active,t)=>{if(!active){since=null;latch=false;return false}if(since===null)since=t;if(!latch&&t-since>=ms){latch=true;return true}return false}}
export function sceneCommand(state){return !state.point&&(state.ok||state.handCount>=2||state.openness<.28||state.openness>.72)}
const resumeHold=createHold(450);
const hold=createHold(),button=document.createElement('button');button.type='button';button.className='icon-btn icon-btn--wide';button.style.cssText='width:auto;padding:0 10px;white-space:nowrap;font:inherit;font-size:12px;letter-spacing:1px';button.setAttribute('aria-pressed','false');
function toggle(){gesture.scenePaused=!gesture.scenePaused;button.textContent=gesture.scenePaused?'继续':'暂停';button.setAttribute('aria-pressed',String(gesture.scenePaused));bus.emit('ui:toast',{msg:gesture.scenePaused?'已停住树和照片，食指仍可选择。':'已恢复运动',dur:2000})}
button.textContent='暂停';button.onclick=toggle;document.querySelector('.top-actions')?.appendChild(button);
const cursor=document.createElement('div');cursor.style.cssText='position:fixed;width:38px;height:38px;margin:-19px;pointer-events:none;border-radius:50%;z-index:2147483646;box-shadow:0 0 18px #ffdc8a;border:2px solid #ffe0a0;display:none';
cursor.style.inset='auto';cursor.style.padding='0';cursor.style.overflow='visible';cursor.style.color='#ffe0a0';cursor.style.backgroundColor='transparent';
if(typeof cursor.showPopover==='function')cursor.setAttribute('popover','manual');
let topLayer=null;
const note=document.createElement('span');note.style.cssText='position:absolute;top:42px;left:-32px;width:110px;text-align:center;color:#ffe9b8;font:11px sans-serif;text-shadow:0 1px 4px #000';cursor.append(note);document.body.append(cursor);
let target=null,since=0,latched=false,last=0;
function reset(){target=null;since=0;latched=false}
export function updateNavigation(landmarks,t){
 const scissors=landmarks.length===1&&(isScissors(landmarks[0])||(gesture.mlActive&&gesture.mlControlLabel==='scissors'));gesture.pausePose=scissors;if(hold(scissors,t))toggle();
 if(scissors){gesture.point=false;gesture.ok=false;gesture.spin=0;gesture.spinActive=false}
 gesture.zoomScale=1;gesture.zoomActive=false;
 const pointing=gesture.handPresent&&gesture.point&&!scissors;
 const command=gesture.handPresent&&!scissors&&!gesture.extraModalOpen&&sceneCommand(gesture);
 if(resumeHold(command&&Boolean(gesture.scenePaused),t)&&gesture.scenePaused)toggle();
 gesture.spin=(!gesture.scenePaused&&!pointing&&!scissors&&gesture.handCount===1&&gesture.openness>.65&&!gesture.ok&&!gesture.extraModalOpen)?palmTurn(gesture.palmX):0;gesture.spinActive=Math.abs(gesture.spin)>.01;
 // 食指只用于照片；菜单、信封、愿望等界面使用鼠标。
 cursor.style.display='none';gesture.uiPointing=false;reset();last=t;

}

requestAnimationFrame(function stale(t){if(t-last>600){gesture.spin=0;gesture.spinActive=false;gesture.uiPointing=false;cursor.style.display="none";}requestAnimationFrame(stale)});
