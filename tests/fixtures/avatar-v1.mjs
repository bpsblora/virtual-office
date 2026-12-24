// Frozen V1 storage contract, 2026-12-24. Tests only. Keep independent of the live V2 codec.
const extras = [
  "cut",
  "wrapColor",
  "wrap",
  "face",
  "mood",
  "shoe",
  "shoeColor",
  "lanyard",
  "card",
  "watch",
  "topColor",
  "pattern",
  "cap",
  "hatColor",
];
const base = [
  "characterType",
  "style",
  "skin",
  "hair",
  "shirt",
  "pants",
  "outfit",
  "sleeve",
  "bottom",
  "bottomColor",
  "glasses",
];
const fields = [...base, ...extras];
export function unpackAvatar(data) {
  if (!data || !Array.isArray(data.v2)) return data;
  const { v2, ...avatar } = data;
  const keys = v2.length === extras.length ? extras : fields;
  keys.forEach((key, i) => {
    if (v2[i] != null) avatar[key] = v2[i];
  });
  return avatar;
}

// Status and desk notes must stay directly readable by the desk list.
// Preserve legacy keys when possible. Fall back to packing the whole look
// for a long note, without truncating the text or changing the Apps Script.
export function packAvatar(avatar) {
  const data = { ...avatar };
  if (JSON.stringify(data).length <= 400) return data;
  for (const keys of [extras, fields]) {
    data.v2 = keys.map((key) => avatar[key] ?? null);
    for (const key of keys) delete data[key];
    if (JSON.stringify(data).length <= 400) return data;
  }
  throw new Error("Profil terlalu besar. Pendekkan catatan meja lalu simpan kembali.");
}
