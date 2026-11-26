/* ============================================================
 * map.js —— 互动地图手势层
 * 双指放缩 / 单指移动 / 双击放大 / 点按选中景点
 * ============================================================ */
(function () {
  var viewport, world, scale = 1, minScale = 1, maxScale = 4, tx = 0, ty = 0;

  function apply() {
    world.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
  }

  function init() {
    viewport = document.getElementById('viewport');
    world = document.getElementById('world');
    if (!viewport || !world) return;
    apply();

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
        // 点按（未移动、时间短）→ 双击检测 → 景点选择
        if (!moved && dt < 350) {
          var now = Date.now();
          if (lastTap && now - lastTap < 300 && lastTapPt &&
              Math.hypot(e.clientX - lastTapPt.x, e.clientY - lastTapPt.y) < 30) {
            zoomAt(e.clientX, e.clientY, Math.min(maxScale, scale * 1.8));
            lastTap = 0;
          } else {
            lastTap = now; lastTapPt = { x: e.clientX, y: e.clientY };
            var poiEl = document.elementFromPoint(e.clientX, e.clientY);
            if (poiEl) {
              var chip = poiEl.closest('.poi-chip');
              if (chip) {
                window.dispatchEvent(new CustomEvent('poi-select', { detail: chip.dataset.id }));
              }
            }
          }
        }
      }
      if (pointers.size < 2) startDist = 0;
    }
    viewport.addEventListener('pointerup', endPointer);
    viewport.addEventListener('pointercancel', endPointer);
    viewport.addEventListener('wheel', function (e) {           // 桌面滚轮缩放
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, Math.min(maxScale, Math.max(minScale, scale * (e.deltaY < 0 ? 1.15 : 0.87))));
    }, { passive: false });
  }

  function zoomAt(cx, cy, target) {
    var rect = viewport.getBoundingClientRect();
    var px = cx - rect.left, py = cy - rect.top;
    var k = target / scale;
    tx = px - k * (px - tx);
    ty = py - k * (py - ty);
    scale = target;
    clamp(); apply();
  }

  function clamp() {
    var rect = viewport.getBoundingClientRect();
    var w = rect.width * scale, h = rect.height * scale;
    var maxX = Math.max(0, (w - rect.width) / 2), maxY = Math.max(0, (h - rect.height) / 2);
    tx = Math.min(maxX, Math.max(-maxX, tx));
    ty = Math.min(maxY, Math.max(-maxY, ty));
  }

  function reset() { scale = 1; tx = 0; ty = 0; apply(); }

  window.MapGestures = { init: init, reset: reset, zoomAt: zoomAt };
})();
