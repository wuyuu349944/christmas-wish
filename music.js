import { bus } from './store.js';
const panel = document.createElement('section');
panel.id='music-controls';
panel.setAttribute('aria-label', '背景音乐');
panel.style.cssText = 'position:fixed;left:auto;bottom:auto;right:24px;top:100px;z-index:1000;max-width:calc(100vw - 40px);padding:10px 14px;border:1px solid #b99a5766;border-radius:14px;background:#10100ee8;color:#f4dfaa;font:12px/1.6 sans-serif;backdrop-filter:blur(12px)';
panel.innerHTML = `<div style="display:flex;align-items:center;gap:12px"><button type="button" style="cursor:pointer;background:#e8d5a5;color:#202018;border:0;border-radius:8px;padding:7px 12px">播放音乐</button><span>平安夜 · 钢琴</span><label>音量 <input aria-label="音乐音量" type="range" min="0" max="1" step="0.01" value="0.3" style="width:70px;vertical-align:middle"></label></div><details style="margin-top:4px"><summary style="cursor:pointer">音乐来源</summary><a href="https://incompetech.com/" target="_blank" rel="noopener" style="color:inherit">Silent Night — Kevin MacLeod (incompetech.com)</a><br>Licensed under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener" style="color:inherit">CC BY 3.0</a></details><div role="status"></div>`;
// 控制卡片只保留播放和音量，音乐署名保留在 MUSIC-CREDIT.txt。
panel.querySelector('span')?.remove();
panel.querySelector('details')?.remove();
panel.querySelector('[role="status"]').style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
document.body.appendChild(panel);
const audio = new Audio(window.__XMAS_GIFT__?.music||new URL('./background-music.mp3', import.meta.url).href);
audio.loop = true; audio.volume = 0.3; audio.preload = 'auto';
const button = panel.querySelector('button');
const status = panel.querySelector('[role="status"]');
let wantsPlay = false, manuallyPaused = false, retryTimer = null, retries = 0, pending = false;
function clearRetry() { if (retryTimer !== null) clearTimeout(retryTimer); retryTimer = null; }
async function playMusic(userAction = false) {
  if (userAction) { manuallyPaused = false; wantsPlay = true; retries = 0; }
  if (!wantsPlay || manuallyPaused || pending) return;
  pending = true; status.textContent = '正在加载音乐…';
  try {
    if (audio.error) audio.load();
    await audio.play();
    if (manuallyPaused || !wantsPlay) { audio.pause(); return; }
    status.textContent = '';
  } catch (error) {
    if (error?.name === 'NotAllowedError') status.textContent = '点击播放音乐即可聆听。';
    else if (wantsPlay && !manuallyPaused) scheduleRetry();
  } finally { pending = false; }
}
function scheduleRetry() {
  if (!wantsPlay || manuallyPaused || retryTimer !== null) return;
  if (retries >= 3) { status.textContent = '音乐暂不可用，点击播放按钮重试。'; return; }
  retries++;status.textContent = '正在恢复音乐…';
  retryTimer = setTimeout(() => { retryTimer = null; if (!manuallyPaused && wantsPlay) playMusic(); }, 1500);
}
button.addEventListener('click', () => {
  if (wantsPlay && !manuallyPaused) {
    manuallyPaused = true; wantsPlay = false; clearRetry(); audio.pause();
    button.textContent = '播放音乐'; status.textContent = '';
  } else { playMusic(true); }
});
audio.addEventListener('playing', () => { if (wantsPlay && !manuallyPaused) { button.textContent = '暂停音乐'; status.textContent = ''; retries = 0; clearRetry(); } });
audio.addEventListener('play', () => { button.textContent = '暂停音乐'; });
audio.addEventListener('pause', () => { if (manuallyPaused || !wantsPlay) button.textContent = '播放音乐'; else scheduleRetry(); });
audio.addEventListener('ended', () => { if (wantsPlay && !manuallyPaused) { audio.currentTime = 0; playMusic(); } });
audio.addEventListener('error', () => { if (wantsPlay && !manuallyPaused) scheduleRetry(); });
panel.querySelector('input').addEventListener('input', event => { audio.volume = Number(event.target.value); });
// 首次进入时由真实点击开启；手动暂停后，其他按钮不会重新开启音乐。
document.addEventListener('xmas:music-play', () => { if (!manuallyPaused) { wantsPlay = true; playMusic(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && wantsPlay && !manuallyPaused && audio.paused) playMusic(); });
// 净屏只隐藏控件，不暂停音乐。
const musicExperience = document.getElementById('experience');
new MutationObserver(() => { panel.hidden = musicExperience.classList.contains('is-cinema'); }).observe(musicExperience, { attributes: true, attributeFilter: ['class'] });

export function getMusicSource(){return audio.src;}
bus.on('gift:music',source=>{const resume=wantsPlay&&!manuallyPaused;audio.src=source;audio.load();if(resume)playMusic()});
