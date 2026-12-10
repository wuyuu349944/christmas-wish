import { bus } from './store.js';
export const DEFAULT_NICKNAME = '给你';
const KEY='xmas-dedication-v1';
let nickname=window.__XMAS_GIFT__?.nickname||DEFAULT_NICKNAME;
try { const saved=window.__XMAS_GIFT__?null:localStorage.getItem(KEY);if(saved!==null)nickname=saved.trim()||'你'; } catch {}
export function getNickname(){return nickname;}
export function formatNickname(text){return String(text??'').replace(/\{\{nickname\}\}/g,()=>nickname);}
function updateLabels(){document.querySelectorAll('[data-nickname]').forEach(el=>{el.textContent=nickname});}
export function setNickname(value){const next=String(value??'').trim()||'你';const changed=next!==nickname;nickname=next;updateLabels();if(changed)bus.emit('recipient:changed',nickname);return nickname;}
updateLabels();
