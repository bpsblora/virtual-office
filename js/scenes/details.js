// The accents match the front-facing PNGs. Keep preview assets untouched.
export function addAccents(scene) {
  const effects = [];
  for (const item of scene.map.furniture) {
    if (item.key !== "server" && item.key !== "meja-kopi") continue;
    const layer = scene.add.graphics().setPosition(item.x, item.y).setDepth(item.y + 4.5);
    effects.push({ layer, key: item.key });
  }
  let lastFrame = -1;
  return time => {
    const frame = scene.reduceMotion || scene.fit ? -1 : Math.floor(time / 180);
    if (frame === lastFrame) return;
    lastFrame = frame;
    for (const { layer, key } of effects) {
      layer.clear();
      if (frame < 0 || scene.previewKeys?.has(key)) continue;
      if (key === "server") {
        for (let row = 0; row < 5; row++) {
          const busy = (frame + row * 3) % 11 < 3;
          layer.fillStyle(busy ? 0xc1fff0 : 0x4aa38e).fillRect(-14, -56 + row * 13, 3, 2);
          layer.fillStyle(busy ? 0x77d6be : 0xffc887).fillRect(22, -56 + row * 13, 3, 2);
        }
      } else {
        for (let i = 0; i < 3; i++) {
          const age = (frame + i * 5) % 14;
          const x = 7 + Math.round(2 * Math.sin((age + i * 3) * 0.55));
          const y = -22 - age;
          layer.fillStyle(0xffffff, (14 - age) * 0.055).fillRect(x, y, 2, 3);
        }
      }
    }
  };
}

// Frame the desk footprint, including rotated cubicles, without covering the chair.
export function outline(graphics, boxes) {
  graphics.clear();
  if (!boxes?.length) return;
  const edge = n => Math.round((n < 2 ? Math.min : Math.max)(...boxes.map(b => b[n])));
  const left = edge(0) - 4, right = edge(2) + 4, top = edge(1) - 20, bottom = edge(3) + 4;
  for (const x of [left, right]) {
    for (const y of [top, bottom]) {
      for (const [thickness, color] of [[7, 0x125c50], [3, 0xfff9c9]]) {
        const offset = Math.floor(thickness / 2);
        graphics.fillStyle(color, 1);
        graphics.fillRect(x - offset, y - offset - (y === top ? 0 : 9), thickness, 9 + thickness);
        graphics.fillRect(x - offset - (x === left ? 0 : 9), y - offset, 9 + thickness, thickness);
      }
    }
  }
}
