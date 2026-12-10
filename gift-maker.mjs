import { photos, bus } from './store.js';
import { addPhoto, removePhoto } from './main.js';
import { getNickname, DEFAULT_NICKNAME } from './recipient.mjs';
import { getGiftSettings } from './enhancements.mjs';
import { getMusicSource } from './music.js';
import { encryptGift, generateAccessKey, randomGiftId, validateGift, base64 } from './gift-crypto.mjs';
import { allDrafts, deleteDraft, saveDraft, getDraft, getPreference, savePreference } from './gift-store.mjs';
import { makeZip, downloadFile } from './gift-zip.mjs';
if(!window.__XMAS_CREATOR__)throw Error('制作工具仅在本机制作页启用');
const dialog=document.createElement('dialog');dialog.className='gift-maker';dialog.setAttribute('aria-labelledby','maker-title');
dialog.innerHTML=`<button class="maker-close" aria-label="关闭">×</button><h2 id="maker-title">我的专属礼物</h2>
<p class="maker-note">每位朋友一份礼物、一个链接、一把密钥。照片和文字先在本机自动保存，导出时再加密。</p>
<div class="maker-row"><label>To 昵称<input id="maker-nickname" maxlength="200"></label><label>发布后的网站地址<input id="maker-base" type="url" placeholder="https://你的用户名.github.io/christmas-wish/"></label></div>
<details><summary>编辑圣诞信</summary><label>标题<input id="maker-letter-title" maxlength="200"></label><label>正文（空行分段）<textarea id="maker-letter-body" rows="6"></textarea></label><label>落款<input id="maker-signature" maxlength="200"></label><button data-do="letter" class="secondary">保存信件</button></details>
<p><button data-do="save" class="secondary">保存当前礼物</button><button data-do="new" class="secondary">新建另一份礼物</button></p>
<div class="maker-status" role="status" aria-live="polite">正在读取本机草稿…</div>
<h3>生成访问密钥</h3><label>访问密钥（建议用随机密钥，不会写入发布包）<input id="maker-key" type="password" autocomplete="off" maxlength="256" placeholder="留空时自动生成 24 位随机密钥"></label>
<button data-do="random" class="secondary">生成随机密钥</button><button data-do="encrypt">加密并生成专属链接</button>
<div class="maker-result" hidden><p><a id="maker-preview" target="_blank" rel="noopener" style="color:#ead49e">在本机新窗口测试密钥 →</a></p><label>专属链接<input id="maker-link" readonly></label><label>请单独保存这把密钥<input id="maker-final-key" readonly autocomplete="off"></label><button data-do="copy" class="secondary">复制链接和密钥</button><button data-do="gift" class="secondary">下载此份加密礼物</button></div>
<h3>发布与备份</h3><button data-do="site">导出完整网站 ZIP</button><button data-do="backup" class="secondary">导出本机草稿备份</button><button data-do="import" class="secondary">导入草稿备份</button><input id="maker-import" type="file" accept=".json,application/json" hidden>
<p class="maker-note">网站 ZIP 含共用程序和所有已加密礼物；后续新增朋友，只需更新同一个网站。草稿备份未加密，请只留在自己电脑里，不要上传。</p>
<p><button data-do="defaults" class="secondary">显示默认祝福卡（24 张）</button></p><h3>本机保存的礼物</h3><div class="maker-drafts"></div>`;
document.body.appendChild(dialog);const $=q=>dialog.querySelector(q),status=$('.maker-status');
let currentId=randomGiftId(),currentRecord=null,saving=null,saveTimer=null,suspended=false,busy=false,lastEnvelope=null;
window.__XMAS_DRAFT_ID__=currentId;
const mediaCache=new Map();
function tell(s){status.textContent=s}
async function sourceToDataURL(blob){return `data:${blob.type||'application/octet-stream'};base64,${base64(new Uint8Array(await blob.arrayBuffer()))}`}
async function mediaData(src,image=false){
 if(mediaCache.has(src))return mediaCache.get(src);
 const promise=(async()=>{
  const response=await fetch(src);if(!response.ok)throw Error('照片或音乐未能读取，请确认本地文件已加载');const blob=await response.blob();
  if(image){
   if(!blob.type.startsWith('image/'))throw Error('照片格式不正确');
   const bitmap=await createImageBitmap(blob);const factor=Math.min(1,1600/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*factor));canvas.height=Math.max(1,Math.round(bitmap.height*factor));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();return canvas.toDataURL('image/jpeg',.86);
  }
  const clean=new Blob([blob],{type:'audio/mpeg'});return sourceToDataURL(clean);
 })();mediaCache.set(src,promise);
 try{return await promise}catch(e){mediaCache.delete(src);throw e}
}
async function capture(){
 const snapshot=photos.filter(p=>!p.isDefault).map(p=>({src:p.src,caption:p.captionTemplate??p.caption})),preferences=getGiftSettings();
 const captured=[];for(const p of snapshot)captured.push({data:await mediaData(p.src,true),caption:p.caption});
 return validateGift({version:1,nickname:getNickname(),photos:captured,settings:preferences.settings,theme:preferences.theme,snow:preferences.snow,music:await mediaData(getMusicSource())});
}
async function digest(payload){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload))))].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function saveCurrent(){
 if(saving){await saving;return saveCurrent()}
 const id=currentId;saving=(async()=>{const payload=await capture(),hash=await digest(payload),prior=currentRecord?.id===id?currentRecord:await getDraft(id);const record={...prior,id,title:payload.nickname,updated:Date.now(),payload,hash};await saveDraft(record);if(currentId===id)currentRecord=record;await savePreference('last-id',id);tell(`已自动保存「${payload.nickname}」 · ${payload.photos.length} 张照片`);await renderDrafts();return record})();
 try{return await saving}finally{saving=null}
}
function scheduleSave(){if(suspended)return;clearTimeout(saveTimer);saveTimer=setTimeout(()=>saveCurrent().catch(e=>tell(`自动保存失败：${e.message}。请先导出草稿备份。`)),1200)}
for(const event of ['photo:added','photo:removed','photo:caption-changed','recipient:changed','gift:changed'])bus.on(event,scheduleSave);
function syncEditor(){const {settings}=getGiftSettings();$('#maker-nickname').value=getNickname();$('#maker-letter-title').value=settings.letterTitle;$('#maker-letter-body').value=settings.letterParagraphs.join('\n\n');$('#maker-signature').value=settings.signature}
async function loadRecord(record){
 suspended=true;clearTimeout(saveTimer);if(saving)try{await saving}catch{}
 currentId=record.id;window.__XMAS_DRAFT_ID__=currentId;currentRecord=record;window.__XMAS_DRAFT_RESTORED__=true;
 try{for(const p of [...photos])removePhoto(p.id);bus.emit('recipient:set',record.payload.nickname);bus.emit('gift:settings',record.payload.settings);bus.emit('gift:preferences',record.payload);if(record.payload.music)bus.emit('gift:music',record.payload.music);for(const p of record.payload.photos)addPhoto(p.data,p.caption);syncEditor();lastEnvelope=null;$('.maker-result').hidden=true;$('#maker-key').value='';await savePreference('last-id',currentId);tell(`已载入「${record.title}」`)}finally{suspended=false}
 const {ensureBlessings}=await import('./default-blessings.mjs?v=3');ensureBlessings();
}

async function renderDrafts(){const list=$('.maker-drafts');const records=await allDrafts();list.replaceChildren();for(const record of records){const row=document.createElement('div');row.className='draft-row';const label=document.createElement('span');label.textContent=`${record.title} · ${record.payload.photos.length} 张照片 · ${record.envelope?'已有加密版本':'草稿'}`;const button=document.createElement('button');button.className='secondary';button.textContent=record.id===currentId?'当前礼物':'载入';button.disabled=record.id===currentId;button.addEventListener('click',()=>run(()=>loadRecord(record)));const del=document.createElement('button');del.className='secondary';del.textContent='删除';del.style.color='#efb3a6';del.addEventListener('click',()=>{if(!confirm(`删除本机礼物「${record.title}」？此操作无法撤销，已发布的网站不会同步删除。`))return;run(async()=>{clearTimeout(saveTimer);if(saving)await saving;clearTimeout(saveTimer);const active=record.id===currentId;await deleteDraft(record.id);if(active){currentId=randomGiftId();window.__XMAS_DRAFT_ID__=currentId;currentRecord=null;lastEnvelope=null;$('.maker-result').hidden=true;$('#maker-key').value='';await savePreference('last-id',null);}await renderDrafts();tell('本机礼物已删除。'+(active?'当前内容暂留供查看；再次保存会创建新草稿。':''))})});row.append(label,button,del);list.appendChild(row)}}
function baseURL(){let value=$('#maker-base').value.trim();const u=new URL(value);if(u.username||u.password)throw Error('网站地址不能包含账号或密码');if(u.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(u.hostname))throw Error('请填写 HTTPS 网站地址');u.search='';u.hash='';if(!u.pathname.endsWith('/'))u.pathname+='/';return u}
async function encryptCurrent(){
 const base=baseURL(),record=await saveCurrent();let key=$('#maker-key').value.trim();if(!key){key=generateAccessKey();$('#maker-key').value=key}
 tell('正在加密这份礼物…');const envelope=await encryptGift(record.payload,key,record.id);const bytes=new TextEncoder().encode(JSON.stringify(envelope)).length;if(bytes>24*1024*1024)throw Error('这份加密礼物超过 24 MB，请减少照片后重试，以便上传 GitHub');
 currentRecord={...record,envelope,encryptedHash:record.hash};await saveDraft(currentRecord);lastEnvelope=envelope;
 const url=new URL(base);url.searchParams.set('gift',record.id);$('#maker-link').value=url.href;const preview=new URL('./',import.meta.url);preview.searchParams.set('gift',record.id);$('#maker-preview').href=preview.href;$('#maker-final-key').value=key;$('.maker-result').hidden=false;await savePreference('site-base',base.href);tell('专属链接和密钥已生成。请单独保存密钥，再导出网站发布。');await renderDrafts();return envelope;
}
async function exportSite(){
 await encryptCurrent();tell('正在打包共用程序与加密礼物，请稍候…');const response=await fetch('./public-assets.json');if(!response.ok)throw Error('缺少发布文件清单');const manifest=await response.json(),files=[];
 for(const name of manifest.files){const r=await fetch(new URL(name,import.meta.url));if(!r.ok)throw Error(`缺少文件：${name}`);let bytes=await r.arrayBuffer();
  if(name==='index.html'||name==='recipient.mjs'){let text=new TextDecoder().decode(bytes);if(name==='recipient.mjs')text=text.replace('|'+DEFAULT_NICKNAME+'/g','/g');text=text.replaceAll(DEFAULT_NICKNAME,'给你');bytes=new TextEncoder().encode(text).buffer;}
  files.push([name,bytes]);
 }
 const records=await allDrafts(),encrypted=records.filter(r=>r.envelope);for(const r of encrypted)files.push([`gifts/${r.id}.json`,JSON.stringify(r.envelope)]);
 files.push(['photos.json',JSON.stringify({photos:[]})]);files.push(['gift-settings.json',JSON.stringify({letterTitle:'一份圣诞心意',letterParagraphs:['愿你平安喜乐。'],signature:'圣诞快乐',defaultWish:'愿每一天都有好心情。'})]);files.push(['.nojekyll','']);
 files.push(['发布说明.txt','将本 ZIP 的内容发布到一个新的干净网站目录。只发布这里的文件，不要把本机原始照片、草稿备份或密钥上传。每位朋友使用各自链接和密钥。']);
 downloadFile(await makeZip(files),'Christmas_Private_Website.zip');tell(`网站包已导出，含 ${encrypted.length} 份加密礼物。把解压后的内容上传到同一个干净仓库即可。`);
}
async function backup(){const payload=await capture();downloadFile(new Blob([JSON.stringify({format:'christmas-local-backup',version:1,payload})],{type:'application/json'}),`Christmas_Private_Backup_${currentId}.json`);tell('本机草稿备份已导出。它未加密，请勿上传到网站。')}
async function run(fn){if(busy)return;busy=true;dialog.querySelectorAll('button').forEach(b=>b.disabled=true);try{await fn()}catch(e){tell(e.message||'操作失败，请重试')}finally{busy=false;dialog.querySelectorAll('button').forEach(b=>b.disabled=false)}}
$('.maker-close').addEventListener('click',()=>dialog.close());
$('#maker-nickname').addEventListener('change',()=>bus.emit('recipient:set',$('#maker-nickname').value));
$('[data-do="letter"]').addEventListener('click',()=>{const old=getGiftSettings().settings;bus.emit('gift:settings',{...old,letterTitle:$('#maker-letter-title').value.trim()||'一份圣诞心意',letterParagraphs:$('#maker-letter-body').value.split(/\r?\n[\t \u3000]*\r?\n/).filter(s=>s.trim().length>0),signature:$('#maker-signature').value.trim()});scheduleSave();tell('信件已更新，正在自动保存。')});
$('[data-do="save"]').addEventListener('click',()=>run(saveCurrent));
$('[data-do="new"]').addEventListener('click',()=>run(async()=>{await saveCurrent();const old=getGiftSettings();await loadRecord({id:randomGiftId(),title:'新朋友',updated:Date.now(),payload:{version:1,nickname:'新朋友',photos:[],music:await mediaData(getMusicSource()),settings:{letterTitle:'送你一树星光',letterParagraphs:['{{nickname}}，圣诞快乐。','愿你平安喜乐，每天都有值得期待的小事。'],signature:'送你一树星光',defaultWish:'愿每一天都有好心情。'},theme:old.theme,snow:old.snow}});await saveCurrent()}));
$('[data-do="random"]').addEventListener('click',()=>{$('#maker-key').value=generateAccessKey();tell('随机密钥已生成，加密后会显示，方便你复制。')});
$('[data-do="encrypt"]').addEventListener('click',()=>run(encryptCurrent));
$('[data-do="site"]').addEventListener('click',()=>run(exportSite));
$('[data-do="backup"]').addEventListener('click',()=>run(backup));
$('[data-do="copy"]').addEventListener('click',()=>run(async()=>{await navigator.clipboard.writeText(`专属圣诞礼物：${$('#maker-link').value}\n访问密钥：${$('#maker-final-key').value}`);tell('链接和密钥已复制，请只发送给对应朋友。')}));
$('[data-do="gift"]').addEventListener('click',()=>{if(lastEnvelope)downloadFile(new Blob([JSON.stringify(lastEnvelope)],{type:'application/json'}),`${lastEnvelope.id}.json`)});
$('[data-do="import"]').addEventListener('click',()=>$('#maker-import').click());
$('#maker-import').addEventListener('change',()=>run(async()=>{const file=$('#maker-import').files[0];if(!file)return;if(file.size>100*1024*1024)throw Error('备份文件过大');const data=JSON.parse(await file.text());if(data.format!=='christmas-local-backup'||data.version!==1)throw Error('不是可识别的草稿备份');validateGift(data.payload);await loadRecord({id:randomGiftId(),title:data.payload.nickname,updated:Date.now(),payload:data.payload});await saveCurrent();$('#maker-import').value=''}));
const launch=document.createElement('button');launch.className='gift-maker-launch';launch.textContent='制作与加密分享';launch.type='button';launch.addEventListener('click',async()=>{syncEditor();dialog.showModal();await renderDrafts().catch(e=>tell(e.message))});document.querySelector('.extra-menu-panel')?.appendChild(launch);
try{const base=await getPreference('site-base');$('#maker-base').value=base||'https://wuyuu349944.github.io/christmas-wish/';const last=await getPreference('last-id');if(last){const record=await getDraft(last);if(record)await loadRecord(record)}await renderDrafts();if(!currentRecord)tell('制作完成后会自动保存在当前浏览器。进入“回忆”上传照片，再设置昵称和留言。')}catch(e){tell('本机自动保存暂不可用，可使用“导出本机草稿备份”。')}

$('[data-do="defaults"]').addEventListener('click',()=>run(async()=>{const m=await import('./default-blessings.mjs?v=3');if(photos.some(p=>!p.isDefault)){tell('当前有自己的照片。请先到回忆面板删除照片，再启用默认祝福卡。');return}m.ensureBlessings();tell(`已显示 ${photos.filter(p=>p.isDefault).length} 张默认祝福卡；照片数量仍为 0，不影响分享。`)}));
