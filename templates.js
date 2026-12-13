/* ───────── Şablon motoru: AI'a ulaşılamasa bile her istek bir sonuç verir ───────── */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jsonSafe = v => JSON.stringify(v).replace(/</g, '\\u003c');

const TPL_CSS = `
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
html,body{height:100%;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:#f3f6fb;color:#0f1828}
button,input,select{font:inherit;color:inherit}
button{cursor:pointer;border:0;border-radius:12px;background:#e6ecf6;padding:10px 16px;min-height:44px;font-weight:600;touch-action:manipulation;user-select:none;-webkit-user-select:none}
button:active{transform:scale(.97)}button.p{background:var(--a);color:#fff}
input,select{border:1px solid #d5deeb;border-radius:12px;padding:10px 12px;min-height:44px;background:#fff;min-width:0}
.g{height:100%;display:flex;flex-direction:column;overflow:hidden}
header{display:flex;gap:8px;align-items:center;padding:8px 12px;background:#fff;border-bottom:1px solid #e3e9f3;flex-wrap:wrap}
header b{flex:1;min-width:90px}
.chip{background:#eaf1fd;color:#1d4fa8;border-radius:99px;padding:4px 10px;font-weight:700;font-size:13px;font-variant-numeric:tabular-nums}
.stage{flex:1;position:relative;min-height:0;touch-action:none}
canvas{display:block;width:100%;height:100%;touch-action:none}
.ov{position:absolute;inset:0;display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center;text-align:center;padding:20px;background:rgba(244,247,252,.93)}
.ov[hidden]{display:none}.ov .big{font-size:64px;line-height:1}.ov p{max-width:420px;color:#4b5a73;line-height:1.5}
footer{display:flex;gap:8px;padding:10px 12px;background:#fff;border-top:1px solid #e3e9f3}
footer button{flex:1}
.wrap{max-width:720px;margin:0 auto;padding:16px;display:flex;flex-direction:column;gap:12px}
.scroll{height:100%;overflow:auto}
.card{background:#fff;border:1px solid #e3e9f3;border-radius:18px;padding:14px}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.grow{flex:1}.muted{color:#64748b;font-size:14px}h1{font-size:24px}h2{font-size:16px}
`;

function page(o, css, body, js) {
  return `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(o.title)}</title>
<style>:root{--a:${o.accent}}${TPL_CSS}${css}</style></head>
<body>${body}
<script>${js}<\/script>
</body></html>`;
}

/* Ortak oyun çekirdeği — üretilen dosyanın içine gömülür */
function gameKit() {
  const $ = id => document.getElementById(id);
  const cv = $('c'), g = cv.getContext('2d');
  const K = window.K = { $, cv, g, W: 0, H: 0, playing: false };
  K.load = (k, d) => { try { const v = localStorage.getItem('g_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  K.save = (k, v) => { try { localStorage.setItem('g_' + k, JSON.stringify(v)); } catch (e) {} };
  function fit() {
    const r = cv.parentElement.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    K.W = Math.max(r.width, 100); K.H = Math.max(r.height, 100);
    cv.width = K.W * d; cv.height = K.H * d; g.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener('resize', fit); fit();
  K.tap = (id, fn) => $(id) && $(id).addEventListener('pointerdown', e => { e.preventDefault(); fn(); });
