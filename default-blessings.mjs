import {photos,bus} from './store.js';
import {addPhoto,removePhoto} from './main.js';
import {getNickname} from './recipient.mjs';
const wishes=[
'愿{{nickname}}平安喜乐，所愿皆可期。','愿你眼里有光，心中有暖。','愿每个平凡的日子，都藏着小小的惊喜。','愿你走过的路，都有温柔相伴。','愿你勇敢追梦，也能安心休息。','愿这份星光，陪你度过温暖的冬天。',
'好事正在悄悄发生。','愿你每天都有好心情。','愿你的努力，慢慢开花。','愿你被生活温柔以待。','愿你自在，也愿你闪耀。','愿快乐不止在圣诞。','愿你永远保有好奇心。','愿你一觉醒来，满心晴朗。','愿你有热爱，也有期待。','愿你遇见更多美好。','愿你身边常有真诚陪伴。','愿每次出发，都有收获。','愿烦恼少一点，笑容多一点。','愿你吃得香，睡得安。','愿你心有所向，步履从容。','愿你的世界，四季有光。','愿幸运与你不期而遇。','愿明年的你，比今天更快乐。'];
let refreshing=false,timer;
function wrap(ctx,text,width){const rows=[];let line='';for(const char of Array.from(text)){if(line&&ctx.measureText(line+char).width>width){rows.push(line);line=char}else line+=char}if(line)rows.push(line);return rows}
export function drawBlessing(index){
 const canvas=document.createElement('canvas');canvas.width=600;canvas.height=760;const c=canvas.getContext('2d');
 const cream=index%3===1,bg=c.createLinearGradient(0,0,600,760);bg.addColorStop(0,cream?'#faf1dc':'#183c30');bg.addColorStop(1,cream?'#e8d7b5':'#081c17');c.fillStyle=bg;c.fillRect(0,0,600,760);
 c.strokeStyle=cream?'#ad8c53':'#cbb079';c.lineWidth=2;c.strokeRect(27,27,546,706);c.strokeStyle=cream?'#ad8c5360':'#cbb07950';c.strokeRect(37,37,526,686);
 c.textAlign='center';c.fillStyle=cream?'#83673d':'#dfc793';c.font='18px sans-serif';c.fillText('A LITTLE WISH FOR YOU',300,103);
 c.font='64px serif';c.fillText(['✦','❄','✧'][index%3],300,220);
 const text=wishes[index].replaceAll('{{nickname}}',getNickname());c.font='32px "Microsoft YaHei",sans-serif';const rows=wrap(c,text,440),start=370-(rows.length-1)*29;c.fillStyle=cream?'#294537':'#f3e7cc';rows.forEach((line,i)=>c.fillText(line,300,start+i*58));
 c.fillStyle=cream?'#83673d':'#dfc793';c.fillRect(255,586,90,1);c.font='18px sans-serif';c.fillText('MERRY CHRISTMAS',300,640);c.font='15px sans-serif';c.fillText(String(index+1).padStart(2,'0')+' / 24',300,685);
 return canvas.toDataURL('image/png');
}
export function ensureBlessings(){if(refreshing||photos.some(p=>!p.isDefault)||photos.some(p=>p.isDefault))return;refreshing=true;try{for(let i=0;i<24;i++)addPhoto(drawBlessing(i),wishes[i],{isDefault:true,defaultIndex:i})}finally{refreshing=false}}
function schedule(){clearTimeout(timer);timer=setTimeout(ensureBlessings,80)}
bus.on('photo:removed',schedule);
bus.on('recipient:changed',()=>{if(!photos.some(p=>p.isDefault)){schedule();return}refreshing=true;try{for(const p of [...photos])if(p.isDefault)removePhoto(p.id)}finally{refreshing=false}schedule()});
ensureBlessings();

bus.on('gift:preferences',schedule);
bus.on('gift:settings',schedule);
setTimeout(ensureBlessings,300);
