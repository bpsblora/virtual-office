// Pointer capture isolates the stick from map gestures. A cancelled drag never becomes a tap.
import { SPEED } from "./gait.js";
export function bindInput(scene) {
  const canvas = scene.game.canvas,
    joy = document.querySelector("#joy"),
    stick = joy.firstElementChild;
  const abort = new AbortController();
  const listen = (el, type, fn) => el.addEventListener(type, fn, { signal: abort.signal, passive: false });
  const keys = new Set(),
    fingers = new Map();
  let joystick = null,
    ax = 0,
    ay = 0,
    origin,
    drag = false,
    pinch = 0;
  const modal = () => document.querySelector("dialog[open]");
  const reset = () => {
    keys.clear();
    fingers.clear();
    drag = false;
    canvas.classList.remove("drag");
    ax = ay = 0;
    joystick = null;
    stick.style.transform = "";
    joy.classList.remove("active");
  };
  listen(window, "keydown", (e) => {
    if (modal() || e.ctrlKey || e.altKey || e.metaKey) return;
    if (
      [
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "ShiftLeft",
        "ShiftRight",
      ].includes(e.code)
    ) {
      e.preventDefault();
      keys.add(e.code);
    }
  });
  listen(window, "keyup", (e) => keys.delete(e.code));
  listen(window, "blur", reset);
  listen(window, "resize", reset);
  listen(document, "visibilitychange", reset);
  listen(document, "focusin", (e) => {
    if (e.target.closest("dialog")) reset();
  });
  function steer(e) {
    if (joystick !== e.pointerId) return;
    const box = joy.getBoundingClientRect();
    const dx = e.clientX - box.left - box.width / 2,
      dy = e.clientY - box.top - box.height / 2;
    const len = Math.hypot(dx, dy) || 1,
      scale = Math.min((box.width * 0.28) / len, 1);
    stick.style.transform = "translate(" + dx * scale + "px," + dy * scale + "px)";
    const speed = Math.max(0, (Math.min(1, len / (box.width * 0.28)) - 0.12) / 0.88);
    ax = (dx / len) * speed;
    ay = (dy / len) * speed;
  }
  listen(joy, "pointerdown", (e) => {
    if (joystick !== null || e.button !== 0) return;
    e.preventDefault();
    joy.setPointerCapture(e.pointerId);
    joystick = e.pointerId;
    joy.classList.add("active");
    steer(e);
  });
  listen(joy, "pointermove", steer);
  function position(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }
  function span() {
    const [a, b] = fingers.values();
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  }
  listen(canvas, "pointerdown", (e) => {
    if (modal() || e.button !== 0 || fingers.size >= 2) return;
    canvas.setPointerCapture(e.pointerId);
    const point = position(e);
    fingers.set(e.pointerId, point);
    if (fingers.size === 2) {
      drag = true;
      pinch = span();
    } else {
      origin = point;
      drag = false;
    }
  });
  listen(canvas, "pointermove", (e) => {
    const old = fingers.get(e.pointerId);
    const p = position(e);
    if (!old) {
      if (!fingers.size && e.pointerType === "mouse") scene.hover(p);
      return;
    }
    fingers.set(e.pointerId, p);
    if (fingers.size === 2) {
      const [a, b] = fingers.values();
      scene.zoom(span() / pinch, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      pinch = span();
      return;
    }
    if (!drag && Math.hypot(p.x - origin.x, p.y - origin.y) < 6) return;
    const from = drag ? old : origin;
    drag = true;
    canvas.classList.add("drag");
    scene.pan(p.x - from.x, p.y - from.y);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    listen(joy, type, (e) => {
      if (joystick !== e.pointerId) return;
      joystick = null;
      ax = ay = 0;
      stick.style.transform = "";
      joy.classList.remove("active");
    });
    listen(canvas, type, (e) => {
      if (!fingers.delete(e.pointerId)) return;
      if (type === "pointerup" && !drag && !modal() && !fingers.size) {
        const p = position(e);
        if (Math.hypot(p.x - origin.x, p.y - origin.y) < 6) scene.tap(p);
      }
      if (!fingers.size) canvas.classList.remove("drag");
    });
  }
  listen(canvas, "wheel", (e) => {
    e.preventDefault();
    if (!modal()) scene.zoom(Math.exp(-e.deltaY * 0.0012), position(e));
  });
  listen(canvas, "pointerleave", () => scene.hover(null));
  const down = (a, b) => Number(keys.has(a) || keys.has(b));
  return {
    read(out) {
      const slow = down("ShiftLeft", "ShiftRight") ? SPEED.walk / SPEED.run : 1;
      out.x = (down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft")) * slow + ax;
      out.y = (down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp")) * slow + ay;
      if (modal()) out.x = out.y = 0;
      const len = Math.max(1, Math.hypot(out.x, out.y));
      out.x /= len;
      out.y /= len;
    },
    destroy() {
      reset();
      abort.abort();
    },
  };
}
