const VERSION=1, ITERATIONS=600000, MAX_BYTES=100*1024*1024;
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
export function base64(bytes){let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s)}
function unbase64(value){if(typeof value!=='string'||value.length>Math.ceil(MAX_BYTES*4/3)+100||! /^[A-Za-z0-9+/]*={0,2}$/.test(value))throw Error('礼物文件格式不正确');const s=atob(value),out=new Uint8Array(s.length);for(let i=0;i<s.length;i++)out[i]=s.charCodeAt(i);return out}
export function randomGiftId(){return [...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('')}
export function generateAccessKey(){return base64(crypto.getRandomValues(new Uint8Array(18))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')}
export function isGiftId(id){return typeof id==='string'&&/^[A-Za-z0-9_-]{16,64}$/.test(id)}
function secret(value){const s=String(value??'').trim().normalize('NFC');if(s.length<12||s.length>256)throw Error('访问密钥需为 12～256 个字符，建议使用随机生成的密钥');return s}
async function derive(password,salt){if(!crypto?.subtle)throw Error('请通过 HTTPS 或 localhost 打开');const material=await crypto.subtle.importKey('raw',enc.encode(secret(password)),{name:'PBKDF2'},false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
function aad(id){return enc.encode(`christmas-private-gift:${VERSION}:${id}`)}
export function validateGift(gift){
 if(!gift||gift.version!==1||typeof gift.nickname!=='string'||!gift.nickname.trim()||gift.nickname.length>200)throw Error('礼物内容不完整');
 if(!Array.isArray(gift.photos)||gift.photos.length>200)throw Error('礼物照片数量不正确');
 for(const p of gift.photos){if(!p||typeof p.caption!=='string'||p.caption.length>2000||typeof p.data!=='string'||!/^data:image\/(?:jpeg|png|webp|gif|avif);base64,[A-Za-z0-9+/]+=*$/.test(p.data))throw Error('照片内容不正确')}
 if(gift.music!==null&&(typeof gift.music!=='string'||!/^data:audio\/(?:mpeg|mp3|wav|ogg|mp4|x-wav);base64,[A-Za-z0-9+/]+=*$/.test(gift.music)))throw Error('音乐内容不正确');
 if(!gift.settings||!Array.isArray(gift.settings.letterParagraphs)||gift.settings.letterParagraphs.length>30||gift.settings.letterParagraphs.some(p=>typeof p!=='string'||p.length>20000))throw Error('信件内容不正确');
 for(const field of ['letterTitle','signature','defaultWish'])if(typeof gift.settings[field]!=='string'||gift.settings[field].length>2000)throw Error('礼物设置不正确');
 if(!['ice','gold','pink'].includes(gift.theme)||typeof gift.snow!=='boolean')throw Error('配色设置不正确');
 return gift;
}
export async function encryptGift(gift,password,id=randomGiftId()){
 validateGift(gift);if(!isGiftId(id))throw Error('礼物编号不正确');const data=enc.encode(JSON.stringify(gift));if(data.length>MAX_BYTES-32)throw Error('礼物内容过大，请减少照片');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await derive(password,salt);
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(id),tagLength:128},key,data);
 return {format:'christmas-encrypted-gift',version:VERSION,id,kdf:'PBKDF2-SHA256',iterations:ITERATIONS,cipher:'AES-256-GCM',salt:base64(salt),iv:base64(iv),data:base64(new Uint8Array(bytes))};
}
export async function decryptGift(envelope,password,expectedId){
 if(!envelope||envelope.format!=='christmas-encrypted-gift'||envelope.version!==VERSION||!isGiftId(envelope.id)||envelope.id!==expectedId||envelope.kdf!=='PBKDF2-SHA256'||envelope.iterations!==ITERATIONS||envelope.cipher!=='AES-256-GCM')throw Error('礼物文件格式不正确');
 const salt=unbase64(envelope.salt),iv=unbase64(envelope.iv),data=unbase64(envelope.data);if(salt.length!==16||iv.length!==12||data.length<16)throw Error('礼物文件格式不正确');
 try {const key=await derive(password,salt);const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad(expectedId),tagLength:128},key,data);return validateGift(JSON.parse(dec.decode(plain)))}catch{throw Error('密钥不正确，或礼物文件已损坏')}
}
