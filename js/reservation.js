// All entrances (map, search, personal reservation) use the same live decision.
export function deskState(api, desk) {
  if (!api.ready)
    return {
      tone: "unknown",
      label: "Belum diketahui",
      action: "read",
      button: "Perbarui",
      notice: "Status meja belum tersedia. Perbarui sebelum memesan.",
    };
  const mine = api.mine;
  if (mine === desk.id)
    return {
      tone: "mine",
      label: "Meja saya",
      action: "cancel",
      button: "Batalkan",
      notice: "Meja ini sudah Anda pesan untuk hari ini.",
    };
  const taken = !!api.desks[desk.id];
  const state = taken ? { tone: "busy", label: "Terisi" } : { tone: "free", label: "Tersedia" };
  if (taken)
    return {
      ...state,
      notice: "Meja ini sudah dipesan. Anda tetap bisa berjalan ke dekat meja.",
      action: "find",
      button: "Cari meja lain",
    };
  if (mine)
    return {
      ...state,
      action: "mine",
      button: "Meja saya",
      notice: "Anda sudah memesan " + mine.toUpperCase() + ". Batalkan reservasi itu jika ingin pindah meja.",
    };
  if (!api.user)
    return {
      ...state,
      action: "login",
      button: "Masuk untuk pesan",
      notice: "Masuk untuk melanjutkan. Meja ini tetap dipilih setelah Anda masuk.",
    };
  return {
    ...state,
    action: "reserve",
    button: "Pesan meja",
    notice: api.repository?.syncActor
      ? "Reservasi simulasi ini terlihat di kedua jendela demo hingga dibatalkan atau hari berganti (WIB)."
      : api.demo
      ? "Reservasi simulasi hanya berlaku di halaman ini."
      : "Reservasi berlaku hari ini. Izinkan akses lokasi saat diminta untuk verifikasi kehadiran.",
  };
}
export const longDate = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function paintDesk(canvas, art, key) {
  const ctx = canvas.getContext("2d"),
    img = art[key];
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  const scale = Math.min(1, canvas.width / img.width, canvas.height / (img.height * 0.84));
  const w = Math.round(img.width * scale),
    h = Math.round(img.height * scale);
  ctx.drawImage(
    img,
    Math.floor((canvas.width - w) / 2),
    Math.floor((canvas.height - h) / 2) + (key.startsWith("kubikel") ? 14 : 7),
    w,
    h,
  );
}
export function welcome(canvas, art) {
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  rect(0, 0, 256, 80, "#c9e3d6");
  rect(0, 48, 256, 5, "#649782");
  rect(0, 51, 256, 2, "#4c806b");
  for (let x = 0; x < 256; x += 32) ctx.drawImage(art.parket, x, 53);
  for (const x of [18, 96, 174]) ctx.drawImage(art["jendela-utara"], x, -11);
  ctx.drawImage(art.tanaman, 4, 1, 48, 72);
  ctx.drawImage(art.rak_dokumen, 181, 1, 60, 80);
  ctx.drawImage(art.tanaman, 217, 29, 35, 52);
  ctx.drawImage(art.meja_S, 40, 2, 80, 106);
  ctx.drawImage(art.kursi_E, 90, 19, 48, 64);
  rect(123, 69, 23, 3, "#956c5c6b");
  ctx.drawImage(art.idle, 0, 0, 32, 64, 118, 11, 32, 64);
}
