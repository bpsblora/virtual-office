import { background } from "../scenes/floor.js";
import { pivot } from "../systems/art.js";

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const depth = (o) => o.y + (o.key.startsWith("kursi_") ? -10 : 4);
export function drawingItems(map, flagged) {
  let loose = 0;
  const items = map.furniture.map((o) => {
    const code = o.desk ? "desks:" + map.desks.indexOf(o.desk) : "furniture:" + loose++;
    return { ...o, code, invalid: flagged?.has(o) };
  });
  return items.sort((a, b) => depth(a) - depth(b));
}
export function createStage(canvas, pack, events) {
  const ctx = canvas.getContext("2d");
  let map,
    items,
    ground,
    selection,
    flagged,
    openings = false,
    drag,
    frame;
  let cx = 992,
    cy = 825,
    zoom = 1,
    scale = 1,
    w,
    h;
  function requestDraw() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = null;
        draw();
      });
  }
  function view() {
    // Short canvases have a separate toolbar above the map.
    const usable = h < 300 ? h - 8 : Math.max(h - 76, h * 0.8);
    scale = Math.min(w / 1740, Math.max(1, usable) / 1410) * zoom;
    cx = clamp(cx, 192, 1792);
    cy = clamp(cy, 192, 1472);
    events.zoom(zoom);
    requestDraw();
  }
  function fit() {
    cx = 992;
    cy = 815;
    zoom = 1;
    view();
  }
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    w = width;
    h = height;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    view();
  }
  new ResizeObserver(resize).observe(canvas);
  const world = (x, y) => ({ x: cx + (x - w / 2) / scale, y: cy + (y - h / 2) / scale });
  function magnify(by, x = w / 2, y = h / 2) {
    const before = world(x, y);
    zoom = clamp(zoom * by, 1, 6);
    if (zoom === 1) {
      fit();
      return;
    }
    view();
    const after = world(x, y);
    cx += before.x - after.x;
    cy += before.y - after.y;
    view();
  }
  function draw() {
    if (!map || !w || !h) return;
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    ctx.fillStyle = "#c0d4c6";
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(ground, 0, 0);
    for (const item of items) {
      const [px, py] = pivot(item.key);
      ctx.drawImage(pack.art[item.key], item.x - px, item.y - py);
    }
    if (openings) {
      ctx.fillStyle = "#17342b42";
      ctx.fillRect(192, 192, 1600, 1280);
      for (const type of ["doors", "windows"])
        map[type].forEach(([x, y, u, v], i) => {
          const active = selection === type + ":" + i;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(u, v);
          ctx.strokeStyle = "#fffdfa";
          ctx.lineWidth = (active ? 11 : 8) / scale;
          ctx.stroke();
          ctx.strokeStyle = flagged.has(map[type][i])
            ? "#c13632"
            : active
              ? "#cc5425"
              : type === "doors"
                ? "#167459"
                : "#287bc4";
          ctx.lineWidth = (active ? 7 : 5) / scale;
          ctx.stroke();
        });
    } else {
      for (const item of items) {
        const active = item.code === selection;
        if (active || item.invalid) {
          const boxes = item.boxes.length
            ? item.boxes
            : [[item.x - 18, item.y - 15, item.x + 18, item.y + 15]];
          for (const [x, y, u, v] of boxes) {
            ctx.lineWidth = 3 / scale;
            ctx.strokeStyle = item.invalid ? "#c13632" : "#046149";
            ctx.fillStyle = item.invalid ? "#f54a4055" : "#25dca14a";
            ctx.fillRect(x, y, u - x, v - y);
            ctx.strokeRect(x, y, u - x, v - y);
          }
        }
        if (item.key.startsWith("kursi_") && item.desk) continue;
        ctx.beginPath();
        ctx.arc(item.x, item.y, (active ? 6 : 3.4) / scale, 0, 2 * Math.PI);
        ctx.fillStyle = item.invalid ? "#c13632" : active ? "#df632b" : item.desk ? "#166455" : "#526c9e";
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5 / scale;
        ctx.stroke();
      }
    }
  }
  function hit(x, y) {
    let best = Infinity,
      found = null;
    if (openings) {
      for (const type of ["doors", "windows"])
        map[type].forEach(([a, b, c, d], i) => {
          const dist = Math.hypot(x - clamp(x, a, c), y - clamp(y, b, d)) * scale;
          if (dist < 14 && dist < best) {
            found = type + ":" + i;
            best = dist;
          }
        });
    } else {
      for (const o of items) {
        const distance = Math.hypot(x - o.x, y - o.y);
        if (
          distance < best &&
          (distance * scale < 13 || o.boxes.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d))
        ) {
          best = distance;
          found = o.code;
        }
      }
      if (!found)
        for (let i = items.length - 1; i >= 0; i--) {
          const o = items[i],
            [a, b] = pivot(o.key);
          const img = pack.art[o.key],
            u = Math.floor(x - o.x + a),
            v = Math.floor(y - o.y + b);
          if (
            u >= 0 &&
            u < img.width &&
            v >= 0 &&
            v < img.height &&
            img.getContext("2d").getImageData(u, v, 1, 1).data[3] > 128
          )
            return o.code;
        }
    }
    return found;
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    magnify(e.deltaY > 0 ? 0.8 : 1.25, e.offsetX, e.offsetY);
  };
  canvas.onpointerdown = (e) => {
    if (drag || !e.isPrimary || e.button !== 0) return;
    const { x, y } = world(e.offsetX, e.offsetY);
    const code = hit(x, y);
    drag = { id: e.pointerId, cx, cy, code, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    if (code) events.pick(code);
  };
  canvas.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    if (drag.code) events.drag(dx / scale, dy / scale);
    else if (zoom > 1) {
      cx = drag.cx - dx / scale;
      cy = drag.cy - dy / scale;
      view();
    }
  };
  function end(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const { code, moved } = drag;
    drag = null;
    if (code) events.end(e.type === "pointercancel");
    else if (!moved) events.pick(null);
  }
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = end;
  return {
    fit,
    resize,
    magnify,
    center: () => ({ x: cx, y: cy }),
    reveal(x, y) {
      if (zoom > 1) {
        cx = x;
        cy = y;
        view();
      }
    },
    focus(x, y) {
      cx = x;
      cy = y;
      zoom = Math.max(zoom, Math.min(6, (1.15 * zoom) / scale));
      view();
    },
    set(plan, code, openingMode, redraw, conflicts) {
      flagged = conflicts;
      map = plan;
      selection = code;
      openings = openingMode;
      items = drawingItems(map, flagged);
      if (!ground || redraw) ground = background(map, pack.art, pack.supplied);
      requestDraw();
    },
    clear() {
      map = ground = items = drag = flagged = null;
    },
  };
}
