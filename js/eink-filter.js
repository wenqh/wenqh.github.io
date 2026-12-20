// ==UserScript==
// @name         E-ink 网页加深（滤镜版）
// @version      3.0
// @description  整页过一条色调曲线，图片/视频反向补偿保持原样。按 HiBreak 实测：≤30 显示纯黑、≥230 显示纯白，中间是有麻点的灰。配 EinkTool k=1 用
// @author       vwen
// @match        *://*/*
// @run-at       document-start
// ==/UserScript==

(function () {
    const LEVEL = 2; // 档位：1 轻、2 中、3 重

    // 标准曲线 [输入, 输出]（0 黑 255 白）：深灰文字压向纯黑，浅灰压到中灰（墨水屏上残影少），
    // 快速穿过“接近白色的灰”（麻点最多），≥232 保持纯白。必须单调递增：图片要靠反向曲线还原
    const BASE = [[0, 0], [40, 12], [90, 24], [130, 40], [170, 80], [205, 140], [226, 215], [232, 240], [255, 255]];
    const AMOUNT = [0, 0.5, 1, 1.3][LEVEL]; // 往标准曲线靠多少：0 = 原样，1 = 标准曲线

    // 曲线取样成 33 个点（0..1），给 feFuncX 的 tableValues
    const lerp = (pts, x) => {
        let k = 0;
        while (k < pts.length - 2 && pts[k + 1][0] < x) k++;
        const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
        return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    };
    const curve = BASE.map(([x, y]) => [x, Math.max(0, x + (y - x) * AMOUNT)]);
    const table = pts => Array.from({ length: 33 }, (_, i) => (lerp(pts, i * 255 / 32) / 255).toFixed(4)).join(' ');

    const filter = (id, pts) => `<filter id='${id}' color-interpolation-filters='sRGB'><feComponentTransfer>` +
        ['R', 'G', 'B'].map(c => `<feFunc${c} type='table' tableValues='${table(pts)}'/>`).join('') + `</feComponentTransfer></filter>`;
    const svg = `<svg xmlns='http://www.w3.org/2000/svg'>${filter('d', curve)}${filter('r', curve.map(([x, y]) => [y, x]))}</svg>`;
    const uri = 'data:image/svg+xml,' + svg.replace(/</g, '%3C').replace(/>/g, '%3E');

    const style = document.createElement('style');
    style.textContent = `html{filter:url("${uri}#d")!important}img,video,canvas{filter:url("${uri}#r")!important}`;
    document.documentElement.appendChild(style);
})();
