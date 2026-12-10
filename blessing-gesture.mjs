// 独立祝福规则：使用稳定保持与收手后再触发，不受旧 OK 训练标签影响。
export function isThumbsUp(lm){
 if(!lm||lm.length<21)return false;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
 const palm=Math.max(.015,distance(lm[0],lm[9]));
 const folded=[[8,6],[12,10],[16,14],[20,18]].every(([tip,pip])=>distance(lm[tip],lm[0])<distance(lm[pip],lm[0])*1.12);
 const extended=distance(lm[4],lm[2])>palm*.65;
 const upright=lm[4].y<lm[3].y-palm*.12&&lm[4].y<lm[5].y-palm*.25;
 return folded&&extended&&upright;
}
export function isLoveSign(lm){if(!lm||lm.length<21)return false;const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);const palm=Math.max(.015,d(lm[0],lm[9]));const up=(tip,pip)=>d(lm[tip],lm[0])>d(lm[pip],lm[0])*1.18;return up(8,6)&&up(20,18)&&!up(12,10)&&!up(16,14)&&d(lm[4],lm[2])>palm*.6;}
export function createBlessingHold(hold=700,release=300){let since=null,released=null,latched=false;return(active,t)=>{if(!active){since=null;if(released===null)released=t;if(t-released>=release)latched=false;return{active:false,fire:false,progress:0}}released=null;if(latched)return{active:true,fire:false,progress:1};if(since===null)since=t;const progress=Math.min(1,(t-since)/hold);if(progress>=1){latched=true;return{active:true,fire:true,progress:1}}return{active:false,fire:false,progress}};}
