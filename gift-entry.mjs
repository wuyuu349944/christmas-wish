import { decryptGift, isGiftId } from './gift-crypto.mjs';
const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const params=new URLSearchParams(location.search),id=params.get('gift');
const gate=document.createElement('section');gate.className='gift-gate';
gate.innerHTML='<div class="gift-gate-card"><small>A CHRISTMAS WISH</small><h1>一份只属于你的礼物</h1><p>请输入收到的访问密钥，拆开这份圣诞心意。</p><form><div class="gift-id-field"><label for="gift-access-id">礼物编号</label><input id="gift-access-id" autocomplete="off" spellcheck="false" maxlength="64"></div><label for="gift-access-key">访问密钥</label><input id="gift-access-key" type="password" autocomplete="off" spellcheck="false" maxlength="256" required><button type="submit">打开我的礼物</button><div role="status" aria-live="polite"></div></form></div>';
document.body.appendChild(gate);
const message=gate.querySelector('[role=status]'),form=gate.querySelector('form'),button=gate.querySelector('button'),keyInput=gate.querySelector('#gift-access-key'),idInput=gate.querySelector('#gift-access-id');
if(id&&isGiftId(id)){idInput.value=id;gate.querySelector('.gift-id-field').hidden=true;}
let launching=false;
async function launch(payload=null){
 if(launching)return;launching=true;
 window.__XMAS_GIFT__=payload;window.__XMAS_CREATOR__=!payload&&local;
 if(payload)document.documentElement.classList.add('gift-viewer');
 try{
  await import('./app.js');await import('./music.js');await import('./enhancements.mjs');await import('./layout-photo-controls.mjs');
  if(window.__XMAS_CREATOR__){await import('./photo-caption-editor.mjs');await import('./gift-maker.mjs');}
  await import('./default-blessings.mjs?v=3');
  document.documentElement.classList.remove('gift-locked');gate.remove();
  if(payload){const lock=document.createElement('button');lock.type='button';lock.className='gift-lock-button';lock.textContent='重新上锁';lock.addEventListener('click',()=>location.reload());document.querySelector('.top-actions')?.appendChild(lock);}
 }catch(error){launching=false;message.textContent='页面资源加载失败，请检查文件是否完整，然后刷新。';button.disabled=false;console.error('Gift application failed to load',error);}
}
if(local&&!id){message.textContent='正在打开本地制作页…';await launch();}
else{
 if(id&&!isGiftId(id))message.textContent='链接中的礼物编号不正确，请联系送礼人。';
 form.addEventListener('submit',async event=>{
  event.preventDefault();const giftId=id||idInput.value.trim();if(!isGiftId(giftId)){message.textContent='请填写正确的礼物编号。';return}
  if(!crypto?.subtle){message.textContent='请在 HTTPS 网址的现代浏览器中打开。';return}
  button.disabled=true;message.textContent='正在拆开礼物…';
  try{
   let envelope=null;
   if(local){try{const {getDraft}=await import('./gift-store.mjs');envelope=(await getDraft(giftId))?.envelope||null}catch{}}
   if(!envelope){
    const response=await fetch(new URL(`./gifts/${giftId}.json`,import.meta.url),{cache:'no-store'});
    if(!response.ok)throw Error('礼物尚未上传，或链接不完整，请联系送礼人。');
    const text=await response.text();if(text.length>145*1024*1024)throw Error('礼物文件过大');
    envelope=JSON.parse(text);
   }
   const payload=await decryptGift(envelope,keyInput.value,giftId);
   keyInput.value='';window.__XMAS_GIFT_ID__=giftId;await launch(payload);
  }catch(error){message.textContent=error instanceof SyntaxError?'礼物文件格式不正确。':error.message;keyInput.value='';keyInput.focus();button.disabled=false;}
 });
}
