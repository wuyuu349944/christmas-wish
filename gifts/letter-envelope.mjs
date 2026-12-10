import { bus } from './store.js';
import { getNickname } from './recipient.mjs';
import { getGiftSettings } from './enhancements.mjs';
const dialog=document.getElementById('extra-letter');
if(dialog&&!dialog.dataset.envelopeReady){
 dialog.dataset.envelopeReady='true';
 const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./letter-envelope.css',import.meta.url).href;document.head.appendChild(link);
 const close=dialog.querySelector('.extra-close'),eyebrow=dialog.querySelector('.extra-eyebrow'),title=document.getElementById('extra-letter-title'),body=dialog.querySelector('.extra-letter-body'),signature=dialog.querySelector('.extra-signature');
 const envelope=document.createElement('div');envelope.className='letter-envelope';
 envelope.innerHTML='<div class="letter-envelope-back" aria-hidden="true"></div><article class="letter-paper"><div class="letter-read"><div class="letter-reading-scroll"></div><div class="letter-tools"><span class="letter-status" role="status" aria-live="polite"></span></div></div></article><div class="letter-envelope-edge" aria-hidden="true"></div><div class="letter-envelope-front" aria-hidden="true"></div><span class="letter-wax" aria-hidden="true">✦</span><span class="letter-envelope-address"></span><span class="letter-envelope-postmark" aria-hidden="true">CHRISTMAS<br>WITH LOVE</span>';
 const read=envelope.querySelector('.letter-read'),scroll=envelope.querySelector('.letter-reading-scroll'),paper=envelope.querySelector('.letter-paper'),tools=envelope.querySelector('.letter-tools'),status=envelope.querySelector('.letter-status');
 scroll.append(eyebrow,title,body,signature);dialog.replaceChildren(close,envelope);
 function address(){envelope.querySelector('.letter-envelope-address').textContent=`To: ${getNickname()}`}
 address();bus.on('recipient:changed',address);
 const canEdit=!window.__XMAS_GIFT__;
 if(canEdit){
  const edit=document.createElement('button');edit.type='button';edit.className='letter-edit-button';edit.textContent='编辑这封信';tools.prepend(edit);
  const form=document.createElement('form');form.className='letter-edit-form';form.hidden=true;
  form.innerHTML='<div class="extra-eyebrow">WRITE A LITTLE LETTER</div><h2>写下想说的话</h2><div class="letter-edit-scroll"><label>信件标题<input name="title" maxlength="200" required></label><label>正文（空行分段）<textarea name="body" rows="7" maxlength="30000" required></textarea></label><label>落款<input name="signature" maxlength="200"></label></div><p class="letter-status" role="status"></p><button type="submit" class="letter-save">保存并预览</button><button type="button" class="letter-cancel">取消</button>';
  paper.appendChild(form);
  function finish(){form.hidden=true;read.hidden=false}
  edit.addEventListener('click',()=>{const s=getGiftSettings().settings;form.elements.title.value=s.letterTitle;form.elements.body.value=s.letterParagraphs.join('\n\n');form.elements.signature.value=s.signature;form.querySelector('[role=status]').textContent='';read.hidden=true;form.hidden=false;form.elements.title.focus()});
  form.querySelector('.letter-cancel').addEventListener('click',()=>{finish();edit.focus()});
  form.addEventListener('submit',event=>{
   event.preventDefault();const paragraphs=form.elements.body.value.split(/\r?\n[\t \u3000]*\r?\n/).filter(s=>s.trim().length>0);
   if(!paragraphs.length||paragraphs.length>30||paragraphs.some(p=>p.length>20000)){form.querySelector('[role=status]').textContent='请填写正文，最多 30 段，每段不超过 20000 字。';return}
   const updated={...getGiftSettings().settings,letterTitle:form.elements.title.value.trim()||'一封圣诞信',letterParagraphs:paragraphs,signature:form.elements.signature.value.trim()};
   bus.emit('gift:settings',updated);bus.emit('gift:changed');
   if(window.__XMAS_CREATOR__)status.textContent='信件已更新，正在自动保存到本机。';
   else{try{localStorage.setItem('xmas-letter-settings-v1',JSON.stringify(updated));status.textContent='已保存到当前浏览器。'}catch{status.textContent='本次已更新，但浏览器未能保存。'}}
   finish();scroll.scrollTop=0;edit.focus();
  });
  dialog.addEventListener('close',finish);
  if(!window.__XMAS_CREATOR__){try{const stored=JSON.parse(localStorage.getItem('xmas-letter-settings-v1')||'null');if(stored&&typeof stored.letterTitle==='string'&&Array.isArray(stored.letterParagraphs)&&stored.letterParagraphs.every(p=>typeof p==='string'))bus.emit('gift:settings',stored)}catch{}}
 }else{tools.hidden=true;}
}
