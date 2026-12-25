// ==UserScript==
// @name         瞬间翻页（PageUp / PageDown）
// @match        *://*/*
// @run-at       document-start
// ==/UserScript==
// 翻页器"按键模式"发来的 PageUp / PageDown：拦下 WebView 自带的平滑滚动，改成瞬间翻一屏
(() => {
  const OVERLAP = 40;   // 每次留的重叠（像素，约两行），翻页后能接上前一页最后一行

  // 从屏幕中间的元素往上找真正在滚动的区域（小红书、知乎有的内容在内部 div 里滚），找不到就用整页
  function scroller() {
    let el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      if (/(auto|scroll|overlay)/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1) return el;
    }
    return document.scrollingElement || document.documentElement;
  }

  // 贴着可见区域上边（或下边）的导航栏有多高：看水平正中间那个点，往上找 fixed / sticky 的元素，且不超过区域的三分之一
  function bar(top, bottom, atTop) {
    let el = document.elementFromPoint(innerWidth / 2, atTop ? top + 1 : bottom - 1);
    for (; el && el !== document.documentElement; el = el.parentElement) {
      const p = getComputedStyle(el).position;
      if (p !== 'fixed' && p !== 'sticky') continue;
      const r = el.getBoundingClientRect();
      if (r.height >= (bottom - top) / 3) return 0;
      return Math.max(atTop ? r.bottom - top : bottom - r.top, 0);
    }
    return 0;
  }

  // 不管焦点在哪（包括点过搜索框后焦点留在框里）都翻页
  addEventListener('keydown', e => {
    if (e.key !== 'PageDown' && e.key !== 'PageUp') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const el = scroller();
    const root = el === document.scrollingElement || el === document.documentElement;
    const r = root ? { top: 0, bottom: innerHeight } : el.getBoundingClientRect();
    const top = Math.max(r.top, 0), bottom = Math.min(r.bottom, innerHeight);
    const step = Math.max(bottom - top - bar(top, bottom, true) - bar(top, bottom, false) - OVERLAP, 100);
    el.scrollBy({ top: e.key === 'PageDown' ? step : -step, behavior: 'instant' });
  }, true);
})();
