import {showTrainer} from './gesture-learn.js';
import {gesture,bus} from './store.js';
const style=document.createElement('style');style.textContent=`
#music-controls[hidden]{display:none!important}#music-controls{top:90px!important;right:24px!important;left:auto!important;bottom:auto!important;max-width:min(420px,calc(100vw - 48px))!important;z-index:1250!important}#music-controls>div:first-child{flex-wrap:wrap}
.photo-size-control{display:flex;align-items:center;gap:12px;margin:14px 0 18px;color:#e6d4ac;font:12px/1.8 sans-serif}.photo-size-control input{flex:1;min-width:70px;accent-color:#d7bc80}.photo-size-control output{min-width:38px}
`;document.head.appendChild(style);
let size=1.5;try{const saved=Number(localStorage.getItem('xmas-scatter-photo-size-v1'));if(saved>=.7&&saved<=2.5)size=saved}catch{}
const initial=window.__XMAS_GIFT__?.settings?.scatterPhotoSize;if(Number.isFinite(initial))size=Math.max(.7,Math.min(2.5,initial));gesture.scatterPhotoSize=size;
const box=document.createElement('label');box.className='photo-size-control';box.textContent='散开照片大小';const slider=document.createElement('input');slider.type='range';slider.min='.7';slider.max='2.5';slider.step='.05';slider.value=String(size);slider.setAttribute('aria-label','散开照片大小');const output=document.createElement('output');output.textContent=size.toFixed(2)+'×';box.append(slider,output);document.querySelector('#memory-list')?.before(box);
slider.addEventListener('input',()=>{size=Number(slider.value);gesture.scatterPhotoSize=size;output.textContent=size.toFixed(2)+'×';try{localStorage.setItem('xmas-scatter-photo-size-v1',String(size))}catch{}bus.emit('photo:size',size);bus.emit('gift:changed')});
bus.on('gift:settings',s=>{size=Number.isFinite(s.scatterPhotoSize)?Math.max(.7,Math.min(2.5,s.scatterPhotoSize)):1.5;gesture.scatterPhotoSize=size;slider.value=String(size);output.textContent=size.toFixed(2)+'×'});
let musicButton=null,anchor=null,queued=false;
function sync(){queued=false;const music=document.getElementById('music-controls'),trainer=document.getElementById('trainer-panel'),camera=document.getElementById('camera-panel');if(music&&!musicButton){music.hidden=true;musicButton=document.createElement('button');musicButton.type='button';musicButton.className='icon-btn icon-btn--wide';musicButton.style.cssText='width:auto;padding:0 10px;font:12px sans-serif';musicButton.textContent='♫ 音乐';musicButton.setAttribute('aria-expanded','false');musicButton.onclick=()=>{const open=music.hidden;music.hidden=!open;musicButton.setAttribute('aria-expanded',String(open));if(open&&trainer&&!trainer.classList.contains('is-hidden'))trainer.classList.add('is-hidden')};document.querySelector('.top-actions')?.appendChild(musicButton)}
const visible=Boolean(trainer&&!trainer.classList.contains('is-hidden')&&!trainer.classList.contains('is-min'));
if(visible&&music&&!music.hidden){music.hidden=true;musicButton?.setAttribute('aria-expanded','false')}


}
new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(sync)}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});sync();

// 封面保持收起；首次进入场景默认显示训练师，音乐仅点击时展开。
let entered=false;
function enterPanelDefaults(){if(entered)return;entered=true;const music=document.getElementById('music-controls');if(music)music.hidden=true;musicButton?.setAttribute('aria-expanded','false');showTrainer();}
bus.on('scene:ready',enterPanelDefaults);
if(document.getElementById('experience')?.classList.contains('is-live'))enterPanelDefaults();
