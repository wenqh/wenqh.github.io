// ==UserScript==
// @name         E-ink 网页加深（改颜色版）
// @version      1.0
// @description  不用滤镜，直接改网页的颜色，图片/视频完全不碰。按 HiBreak 实测：≤30 显示纯黑、≥230 显示纯白，中间是有麻点的灰。文字和图标压成纯黑，浅色边框、按钮背景变中灰，大块浅色背景推成纯白。配 EinkTool k=1 用
// @author       vwen
// @match        *://*/*
// @run-at       document-start
// ==/UserScript==

(function () {
    const LEVEL = 2; // 档位：1 轻、2 中、3 重

    const TEXT = [0, 150, 185, 215][LEVEL];  // 文字 / 图标亮度低于它 → 纯黑；再浅（但不到白）→ 深灰 100
    const BOX = [0, 200, 180, 150][LEVEL];   // 按钮、标签这类小块浅色背景 → 这个中灰
    const LINE = [0, 190, 160, 130][LEVEL];  // 浅色边框 → 这个中灰

    // 颜色字符串（rgb / oklch / color(...) 都行）→ [亮度 0..255, 不透明度 0..1]，用 1×1 canvas 换算，按字符串缓存
    const cv = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    const cache = new Map();
    const lum = s => {
        if (!cache.has(s)) {
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = s;
            ctx.fillRect(0, 0, 1, 1);
            const d = ctx.getImageData(0, 0, 1, 1).data;
            cache.set(s, [0.299 * d[0] + 0.587 * d[1] + 0.114 * d[2], d[3] / 255]);
        }
        return cache.get(s);
    };
    const ink = y => y < TEXT ? 0 : y < 230 ? 100 : 255; // 文字、图标

    const SKIP = new Set(['IMG', 'VIDEO', 'CANVAS', 'PICTURE', 'IFRAME', 'SCRIPT', 'STYLE', 'LINK', 'META', 'TITLE', 'HEAD', 'NOSCRIPT']);
    const done = new WeakSet();

    // 先把要改的全算出来（只读），再一起写，避免读写交错反复重排
    function plan(el, out) {
        if (done.has(el) || SKIP.has(el.tagName)) return;
        done.add(el);
        const cs = getComputedStyle(el), set = [];
        const [ty, ta] = lum(cs.color);
        if (ta > 0) set.push(['color', ink(ty)]);
        const [fy, fa] = lum(cs.webkitTextFillColor);
        if (fa > 0 && cs.webkitTextFillColor !== cs.color) set.push(['-webkit-text-fill-color', ink(fy)]);   // 网页单独设过才改：写了会传给里面后加载的白字，把它们变黑；透明的是渐变文字，不动
        const [by, ba] = lum(cs.backgroundColor);
        if (ba > 0.1 && by < 250) {
            const r = el.getBoundingClientRect();
            const big = r.width > innerWidth * 0.6 && r.height > innerHeight * 0.3;
            set.push(['background-color', by < 100 ? 0 : big ? 255 : BOX]);   // 深色底 → 纯黑；大块浅底 → 纯白；小块 → 中灰
        }
        if (parseFloat(cs.borderTopWidth) || parseFloat(cs.borderBottomWidth) || parseFloat(cs.borderLeftWidth)) {
            const [ly, la] = lum(cs.borderTopColor);
            if (la > 0 && ly < 245) set.push(['border-color', ly < 200 ? 0 : LINE]);
        }
        if (el instanceof SVGElement) {
            for (const k of ['fill', 'stroke']) {
                if (cs[k] === 'none' || cs[k].startsWith('url')) continue;
                const [sy, sa] = lum(cs[k]);
                if (sa > 0) set.push([k, ink(sy)]);
            }
        }
        if (set.length) out.push([el, set]);
    }

    function run(root) {
        const out = [];
        plan(root, out);
        root.querySelectorAll('*').forEach(el => plan(el, out));
        for (const [el, set] of out) for (const [k, v] of set) el.style.setProperty(k, `rgb(${v},${v},${v})`, 'important');
    }

    // 第一次处理完之前先不显示正文，免得墨水屏先刷一遍原色再刷一遍；最多等 2 秒
    const hide = document.createElement('style');
    hide.textContent = 'body{visibility:hidden!important}';
    document.documentElement.appendChild(hide);
    const show = () => hide.remove();
    setTimeout(show, 2000);
    document.addEventListener('DOMContentLoaded', () => { try { run(document.body); } finally { show(); } });

    // 后来加进来的内容（无限滚动、弹窗等）攒一批再处理
    let queue = [], timer = 0;
    new MutationObserver(ms => {
        for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) queue.push(n);
        if (!timer) timer = setTimeout(() => {
            timer = 0;
            const q = queue;
            queue = [];
            q.forEach(n => n.isConnected && document.body && run(n));
        }, 50);
    }).observe(document.documentElement, { childList: true, subtree: true });
})();
