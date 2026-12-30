// Bounds common to the two floors, including the entrance south of floor one.
// Each browser also checks its active layout, which can be edited locally.
export function validPosition(p, withPeer = false) {
  if (p?.type !== "position" || Object.keys(p).length !== (withPeer ? 7 : 6) ||
      Object.hasOwn(p, "peer") !== withPeer || (withPeer && !["demo-a", "demo-b"].includes(p.peer)) ||
      ![1, 2].includes(p.floor) || !Number.isFinite(p.x) || !Number.isFinite(p.y) ||
      !Number.isInteger(p.row) || p.row < 0 || p.row > 3) return false;
  const inside = p.x >= 202 && p.x <= 1782 && p.y >= 202 && p.y <= 1462;
  const entrance = p.floor === 1 && p.x >= 1078 && p.x <= 1156 && p.y >= 1462 && p.y <= 1728;
  if (!inside && !entrance) return false;
  return p.seat === null || p.seat === "desk" ||
    (Array.isArray(p.seat) && p.seat.length === 2 && p.seat.every(Number.isFinite) &&
      Math.hypot(p.x - p.seat[0], p.y - p.seat[1]) <= 48);
}
