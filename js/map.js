/* ============================================================
 * map.js —— 互动地图手势层（移动端优化版）
 * 双指放缩 / 单指移动 / 双击放大 / 点按选中景点（带吸附半径）
 * 标签智能显示：按当前缩放级别做碰撞检测，放得下就显示名字，
 * 挤在一起才收成圆点；选中的地标始终显示名字。
 * ============================================================ */
(function () {
  var viewport, world, scale = 1, minScale = 1, maxScale = 5, tx = 0, ty = 0;
  var SNAP_RADIUS = 32;    // 点选吸附半径（屏幕像素）
  var MAP_RATIO = 1000 / 1250;  // 与 assets/map/map.svg 的 viewBox 保持一致
  var relabelTimer = null;

  /* 让 world 保持地图比例（4:5）并居中于视口：
   * 标签百分比坐标才能与 SVG 地图上的建筑插画精确对齐，且建筑不变形 */
  function fitWorld() {
    if (!viewport || !world) return;
    var r = viewport.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var w = r.width, h = w / MAP_RATIO;
    if (h > r.height) { h = r.height; w = h * MAP_RATIO; }
    world.style.width = w + 'px';
    world.style.height = h + 'px';
    world.style.left = ((r.width - w) / 2) + 'px';
    world.style.top = ((r.height - h) / 2) + 'px';
    world.style.right = 'auto';
    world.style.bottom = 'auto';
  }

  function apply() {
    world.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
  }

  /* ---------- 标签碰撞检测 ----------
   * 1) 全部按"带名字"的尺寸测量；
   * 2) 选中项优先保留；其余按顺序贪心保留，重叠的收成圆点。
   * 隐藏只收缩自身（锚点在中心），不会移动其他标签。 */
  function relabel() {
    if (!world) return;
    var chips = world.querySelectorAll('.poi-chip');
    var active = world.querySelector('.poi-chip.chip-active');
    Array.prototype.forEach.call(chips, function (c) { c.classList.remove('lab-off'); });

    var shown = [];
    function collide(r) {
      for (var k = 0; k < shown.length; k++) {
        var s = shown[k];
        if (!(r.r2 + 4 < s.l || r.l - 4 > s.r2 || r.b + 2 < s.t || r.t - 2 > s.b)) return true;
      }
      return false;
    }
    function tryPlace(chip) {
      var rect = chip.getBoundingClientRect();
      var r = { chip: chip, l: rect.left, t: rect.top, r2: rect.right, b: rect.bottom };
      if (collide(r)) {
        chip.classList.add('lab-off');
      } else {
        shown.push(r);
      }
    }
    if (active) tryPlace(active);
    Array.prototype.forEach.call(chips, function (c) {
      if (c !== active) tryPlace(c);
    });
  }

  function scheduleRelabel() {
    if (relabelTimer) clearTimeout(relabelTimer);
    relabelTimer = setTimeout(function () { relabelTimer = null; relabel(); }, 140);
  }

  function init() {
    viewport = document.getElementById('viewport');
    world = document.getElementById('world');
    if (!viewport || !world) return;
    fitWorld();
    apply();
    relabel();

    var pointers = new Map();
    var startDist = 0, startScale = 1, startMid = null;
    var startTx = 0, startTy = 0, downPt = null, moved = false, downTime = 0, lastTap = 0, lastTapPt = null;

    viewport.addEventListener('pointerdown', function (e) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        downPt = { x: e.clientX, y: e.clientY };
        startTx = tx; startTy = ty;
        moved = false; downTime = Date.now();
      } else if (pointers.size === 2) {
        var pts = Array.from(pointers.values());
        startDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        startScale = scale;
        startMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        startTx = tx; startTy = ty;
      }
      viewport.setPointerCapture(e.pointerId);
    });

    viewport.addEventListener('pointermove', function (e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 2 && startDist > 0) {
        var pts = Array.from(pointers.values());
        var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        scale = Math.min(maxScale, Math.max(minScale, startScale * (dist / startDist)));
        var mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        tx = startTx + (mid.x - startMid.x);
        ty = startTy + (mid.y - startMid.y);
        clamp(); moved = true; apply();
      } else if (pointers.size === 1) {
        var dx = e.clientX - downPt.x, dy = e.clientY - downPt.y;
        if (Math.hypot(dx, dy) > 8) moved = true;
        if (moved) { tx = startTx + dx; ty = startTy + dy; clamp(); apply(); }
      }
    });

    function endPointer(e) {
      var wasSingle = pointers.size === 1;
      pointers.delete(e.pointerId);
      if (pointers.size === 0 && wasSingle) {
        var dt = Date.now() - downTime;
        scheduleRelabel();
        if (!moved && dt < 350) {
          var now = Date.now();
          if (lastTap && now - lastTap < 300 && lastTapPt &&
              Math.hypot(e.clientX - lastTapPt.x, e.clientY - lastTapPt.y) < 30) {
            zoomAt(e.clientX, e.clientY, Math.min(maxScale, scale * 1.8));
            lastTap = 0;
          } else {
            lastTap = now; lastTapPt = { x: e.clientX, y: e.clientY };
            /* 先精确命中，再吸附到半径内最近的地标 */
            var chip = null;
            var el = document.elementFromPoint(e.clientX, e.clientY);
            if (el) chip = el.closest('.poi-chip');
            if (!chip) chip = nearestChip(e.clientX, e.clientY);
            if (chip) {
              window.dispatchEvent(new CustomEvent('poi-select', { detail: chip.dataset.id }));
            }
          }
        }
      }
      if (pointers.size < 2) startDist = 0;
    }
    viewport.addEventListener('pointerup', endPointer);
    viewport.addEventListener('pointercancel', endPointer);
    viewport.addEventListener('wheel', function (e) {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, Math.min(maxScale, Math.max(minScale, scale * (e.deltaY < 0 ? 1.15 : 0.87))));
      scheduleRelabel();
    }, { passive: false });
    window.addEventListener('resize', function () { fitWorld(); scheduleRelabel(); });
  }

  /* 点选吸附：找屏幕坐标上离手指最近的景点（在缩放后的真实位置） */
  function nearestChip(px, py) {
    var chips = world.querySelectorAll('.poi-chip');
    var best = null, bestD = SNAP_RADIUS;
    Array.prototype.forEach.call(chips, function (chip) {
      var rect = chip.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var d = Math.hypot(px - cx, py - cy);
      if (d < bestD) { bestD = d; best = chip; }
    });
    return best;
  }

  function zoomAt(cx, cy, target) {
    var rect = viewport.getBoundingClientRect();
    var px = cx - rect.left, py = cy - rect.top;
    var k = target / scale;
    tx = px - k * (px - tx);
    ty = py - k * (py - ty);
    scale = target;
    clamp(); apply();
    scheduleRelabel();
  }

  function clamp() {
    var rect = viewport.getBoundingClientRect();
    var w = rect.width * scale, h = rect.height * scale;
    var maxX = Math.max(0, (w - rect.width) / 2), maxY = Math.max(0, (h - rect.height) / 2);
    tx = Math.min(maxX, Math.max(-maxX, tx));
    ty = Math.min(maxY, Math.max(-maxY, ty));
  }

  function reset() { scale = 1; tx = 0; ty = 0; apply(); relabel(); }

  window.MapGestures = { init: init, reset: reset, zoomAt: zoomAt, relabel: relabel };
})();
