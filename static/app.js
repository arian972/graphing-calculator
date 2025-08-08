const canvas = document.getElementById('graphCanvas');
const ctx = canvas.getContext('2d');
let DPR = Math.max(window.devicePixelRatio || 1, 1);

function resizeCanvas() {
  canvas.width = canvas.clientWidth * DPR;
  canvas.height = canvas.clientHeight * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

let scale = 60; // pixels per unit
let origin = { x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 };
let dragging = false;
let dragStart = null;
let showGrid = true;
let showAxes = true;

const funcs = []; // {expr, color, enabled}

function toWorld(screenX, screenY) {
  return { x: (screenX - origin.x) / scale, y: (origin.y - screenY) / scale };
}
function toScreen(worldX, worldY) {
  return { x: origin.x + worldX * scale, y: origin.y - worldY * scale };
}

function chooseGridSpacing(unitPixels) {
  const scales = [1, 2, 5];
  const target = 100;
  let power = Math.pow(10, Math.floor(Math.log10(target / unitPixels)));
  let best = scales[0] * power;
  for (let s of scales) {
    if (Math.abs(s * power * unitPixels - target) < Math.abs(best * unitPixels - target)) {
      best = s * power;
    }
  }
  if (unitPixels < 20) return 5;
  if (unitPixels < 50) return 1;
  return best;
}

function drawGrid() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);

  // background gradient
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(18,18,18,1)');
  g.addColorStop(1, 'rgba(25,25,25,1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const gridSpacing = chooseGridSpacing(scale);

  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(13,180,243,0.15)';

  if (showGrid) {
    const left = toWorld(0, 0).x,
      right = toWorld(w, 0).x;
    const top = toWorld(0, 0).y,
      bottom = toWorld(0, h).y;

    const startX = Math.floor(left / gridSpacing) * gridSpacing;
    for (let x = startX; x <= right; x += gridSpacing) {
      const sx = toScreen(x, 0).x;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, h);
      ctx.stroke();
    }

    const startY = Math.floor(bottom / gridSpacing) * gridSpacing;
    for (let y = startY; y <= top; y += gridSpacing) {
      const sy = toScreen(0, y).y;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(w, sy);
      ctx.stroke();
    }
  }

  if (showAxes) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(13,180,243,0.9)';
    // x axis
    const y0 = toScreen(0, 0).y;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.lineTo(w, y0);
    ctx.stroke();

    // y axis
    const x0 = toScreen(0, 0).x;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0, h);
    ctx.stroke();
  }

  // Draw axis numbers
  ctx.fillStyle = 'rgba(13,180,243,0.85)';
  ctx.font = '12px Inter, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  // x-axis numbers
  const leftX = toWorld(0, 0).x,
    rightX = toWorld(w, 0).x;
  const xStart = Math.floor(leftX / gridSpacing) * gridSpacing;
  for (let x = xStart; x <= rightX; x += gridSpacing) {
    const screenX = toScreen(x, 0).x;
    if (screenX < 0 || screenX > w) continue;
    ctx.fillText(x.toFixed(2).replace(/\.00$/, ''), screenX, toScreen(0, 0).y + 6);
  }

  // y-axis numbers
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  const topY = toWorld(0, 0).y,
    bottomY = toWorld(0, h).y;
  const yStart = Math.floor(bottomY / gridSpacing) * gridSpacing;
  for (let y = yStart; y <= topY; y += gridSpacing) {
    const screenY = toScreen(0, y).y;
    if (screenY < 0 || screenY > h) continue;
    if (Math.abs(y) < 1e-6) continue; // skip zero label here (already labeled on x-axis)
    ctx.fillText(y.toFixed(2).replace(/\.00$/, ''), toScreen(0, 0).x - 8, screenY);
  }
}

function sanitizeExpression(expr) {
  expr = expr.replace(/\^/g, '**');
  const funcs = [
    'sin',
    'cos',
    'tan',
    'asin',
    'acos',
    'atan',
    'log',
    'ln',
    'exp',
    'sqrt',
    'abs',
    'floor',
    'ceil',
    'round',
    'max',
    'min',
    'pow',
  ];
  funcs.forEach((f) => {
    const re = new RegExp('\\b' + f + '\\b', 'g');
    const mapped = f === 'ln' ? 'Math.log' : 'Math.' + (f === 'ln' ? 'log' : f);
    expr = expr.replace(re, mapped);
  });
  expr = expr.replace(/\bPI\b/g, 'Math.PI');
  expr = expr.replace(/\bE\b/g, 'Math.E');
  return expr;
}

function makeEvaluator(expr) {
  const sanitized = sanitizeExpression(expr);
  try {
    return new Function('x', 'return ' + sanitized + ';');
  } catch (err) {
    console.error('Invalid expression', err);
    return null;
  }
}

function plotFunctions() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const samples = Math.max(400, Math.floor(w));

  funcs.forEach((fn) => {
    if (!fn.enabled) return;
    const evalFn = makeEvaluator(fn.expr);
    if (!evalFn) return;

    ctx.beginPath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = fn.color;

    let first = true;
    for (let i = 0; i <= samples; i++) {
      const sx = (i / samples) * w;
      const world = toWorld(sx, 0);
      let y;
      try {
        y = evalFn(world.x);
      } catch (e) {
        y = NaN;
      }
      if (!isFinite(y)) {
        first = true;
        continue;
      }
      const screen = toScreen(world.x, y);
      if (first) {
        ctx.moveTo(screen.x, screen.y);
        first = false;
      } else {
        ctx.lineTo(screen.x, screen.y);
      }
    }
    ctx.stroke();
  });
}

function render() {
  drawGrid();
  plotFunctions();
}

canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const delta = -e.deltaY;
    const zoomFactor = Math.exp(delta * 0.0015);
    const rect = canvas.getBoundingClientRect();
    const mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const before = toWorld(mouse.x, mouse.y);
    scale *= zoomFactor;
    scale = Math.min(Math.max(scale, 10), 1000); // Clamp scale
    const after = toWorld(mouse.x, mouse.y);
    origin.x += (after.x - before.x) * scale;
    origin.y -= (after.y - before.y) * scale;
    render();
  },
  { passive: false }
);

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  dragStart = {
    x: e.clientX,
    y: e.clientY,
    originX: origin.x,
    originY: origin.y,
  };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - dragStart.x;
  const dy = e.clientY - dragStart.y;
  origin.x = dragStart.originX + dx;
  origin.y = dragStart.originY + dy;
  render();
});
canvas.addEventListener('pointerup', (e) => {
  dragging = false;
  canvas.releasePointerCapture(e.pointerId);
});

// UI binding
const functionsList = document.getElementById('functionsList');
const addForm = document.getElementById('addFuncForm');
const funcInput = document.getElementById('funcInput');
const colorInput = document.getElementById('colorInput');
const resetViewBtn = document.getElementById('resetView');
const exportBtn = document.getElementById('exportPNG');
const gridToggle = document.getElementById('gridToggle');
const axesToggle = document.getElementById('axesToggle');

function refreshFunctionsUI() {
  functionsList.innerHTML = '';
  funcs.forEach((f, i) => {
    const el = document.createElement('div');
    el.className = 'func-item';

    const left = document.createElement('div');
    left.className = 'func-left';

    const sw = document.createElement('input');
    sw.type = 'color';
    sw.className = 'func-swatch';
    sw.value = f.color;
    sw.title = 'Change graph color';
    sw.addEventListener('input', () => {
      f.color = sw.value;
      render();
    });

    const txt = document.createElement('div');
    txt.className = 'func-text';
    txt.textContent = f.expr;

    left.appendChild(sw);
    left.appendChild(txt);

    const right = document.createElement('div');

    const enable = document.createElement('input');
    enable.type = 'checkbox';
    enable.checked = f.enabled;
    enable.title = 'Enable/disable graph';
    enable.addEventListener('change', () => {
      f.enabled = enable.checked;
      render();
    });

    const del = document.createElement('button');
    del.textContent = '✕';
    del.title = 'Delete function';
    del.addEventListener('click', () => {
      funcs.splice(i, 1);
      refreshFunctionsUI();
      render();
    });

    right.appendChild(enable);
    right.appendChild(del);

    el.appendChild(left);
    el.appendChild(right);

    functionsList.appendChild(el);
  });
}

addForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const expr = funcInput.value.trim();
  if (!expr) return;
  funcs.push({ expr, color: colorInput.value, enabled: true });
  funcInput.value = '';
  refreshFunctionsUI();
  render();
});

resetViewBtn.addEventListener('click', () => {
  scale = 60;
  origin = { x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 };
  render();
});

exportBtn.addEventListener('click', () => {
  const tmp = document.createElement('canvas');
  tmp.width = canvas.width;
  tmp.height = canvas.height;
  const tctx = tmp.getContext('2d');
  tctx.drawImage(canvas, 0, 0);
  const url = tmp.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = 'graph.png';
  a.click();
});

gridToggle.addEventListener('change', () => {
  showGrid = gridToggle.checked;
  render();
});

axesToggle.addEventListener('change', () => {
  showAxes = axesToggle.checked;
  render();
});

// Initial demo functions
funcs.push({ expr: 'sin(x)', color: '#0db4f3', enabled: true });
funcs.push({ expr: '0.1*x^3 - x', color: '#f39c12', enabled: true });
refreshFunctionsUI();

function loop() {
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

new ResizeObserver(() => {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  origin.x = w / 2;
  origin.y = h / 2;
  resizeCanvas();
  render();
}).observe(canvas);
