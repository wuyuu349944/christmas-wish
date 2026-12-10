// 食指停留选择：每次连续指向只打开一次，松开食指后可重新选择。
export function createDwellTracker(holdMs = 1000) {
  let target = null, since = 0, last = null, latched = false;
  return {
    reset() { target = null; since = 0; last = null; latched = false; },
    step(id, time, pointing) {
      if (!pointing) { this.reset(); return { progress: 0, fire: false }; }
      if (latched) return { progress: 0, fire: false };
      if (last !== null && time - last > 2000) { target = null; since = time; }
      last = time;
      if (id === null) { target = null; return { progress: 0, fire: false }; }
      if (id !== target) { target = id; since = time; }
      const progress = Math.min(1, Math.max(0, (time - since) / holdMs));
      if (progress === 1) { latched = true; return { progress, fire: true }; }
      return { progress, fire: false };
    }
  };
}

export function choosePhoto(list, x, y, previousId = null) {
  const candidates = list.filter(p => p.visible && x >= p.left - 24 && x <= p.right + 24 && y >= p.top - 24 && y <= p.bottom + 24);
  // 当前目标优先，减少相邻照片之间的抖动；否则优先较靠前的照片。
  return candidates.find(p => p.id === previousId) || candidates.sort((a, b) => a.depth - b.depth || Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] || null;
}

export function initPhotoGesture({ gesture, photos, getScreenPhotos, highlightPhoto, openPhoto, blocked }) {
  const dwell = createDwellTracker();
  let selected = null;
  const cursor = document.createElement('div');
  cursor.style.cssText = 'position:fixed;z-index:140;pointer-events:none;display:none;width:44px;height:44px;transform:translate(-50%,-50%);border:2px solid #ffe5a4;border-radius:50%;box-shadow:0 0 16px #ffe5a477;background:#17140c44';
  cursor.innerHTML = '<svg viewBox="0 0 44 44" style="width:44px;height:44px;transform:rotate(-90deg)"><circle cx="22" cy="22" r="18" fill="none" stroke="#a2ffcf" stroke-width="4" stroke-dasharray="113.1" stroke-dashoffset="113.1"/></svg>';
  const ring = cursor.querySelector('circle');
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:139;pointer-events:none;display:none;border:2px solid #ffe5a4;border-radius:9px;box-shadow:0 0 22px #ffe5a488;color:#fff2cc;font:13px/1.5 sans-serif';
  const label = document.createElement('span');
  label.style.cssText = 'position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);white-space:nowrap;background:#16120deb;border-radius:8px;padding:4px 9px';
  box.appendChild(label); document.body.append(cursor, box);
  function clearHighlight() { if (selected !== null) highlightPhoto(selected, false); selected = null; box.style.display = 'none'; }
  return function updatePhotoGesture(time) {
    const pointing = gesture.handPresent && gesture.point && !gesture.ok && !gesture.pinch;
    if (!pointing) dwell.reset();
    if (!pointing || gesture.uiPointing || blocked()) { clearHighlight(); cursor.style.display = 'none'; if (pointing) dwell.step(null, time, true); return; }
    const x = gesture.pointX * innerWidth, y = gesture.pointY * innerHeight;
    cursor.style.display = 'block'; cursor.style.left = `${x}px`; cursor.style.top = `${y}px`;
    const target = choosePhoto(getScreenPhotos(), x, y, selected);
    if (selected !== (target?.id ?? null)) { clearHighlight(); selected = target?.id ?? null; if (selected !== null) highlightPhoto(selected, true); }
    const result = dwell.step(selected, time, true);
    ring.setAttribute('stroke-dashoffset', String(113.1 * (1 - result.progress)));
    if (target) {
      box.style.display = 'block';
      Object.assign(box.style, { left: `${target.left - 6}px`, top: `${target.top - 6}px`, width: `${target.right - target.left + 12}px`, height: `${target.bottom - target.top + 12}px` });
      label.textContent = result.progress > 0 ? `保持指向 ${Math.round(result.progress * 100)}%` : '停留 1 秒查看 · 松开食指可重选';
    }
    if (result.fire) {
      const rec = photos.find(p => p.id === selected);
      clearHighlight(); cursor.style.display = 'none';
      if (rec) openPhoto(rec);
    }
  };
}
