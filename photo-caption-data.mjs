const STORAGE_KEY = 'xmas-photo-captions-v1';
export function captionKeyFor(src) {
  const s=String(src);let a=2166136261,b=5381;
  for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619)>>>0;b=(Math.imul(b,33)^c)>>>0}
  return `p-${s.length}-${a.toString(16)}-${b.toString(16)}`;
}
export function readCaption(src, fallback='圣诞回忆') {
  if(window.__XMAS_GIFT__||window.__XMAS_DRAFT_RESTORED__)return fallback;
  try {const data=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');const value=data[captionKeyFor(src)];if(typeof value==='string')return value;}catch{}
  return fallback;
}
export function saveCaption(src, caption) {
  try {const data=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');data[captionKeyFor(src)]=caption;localStorage.setItem(STORAGE_KEY,JSON.stringify(data));return true;}catch{return false;}
}
