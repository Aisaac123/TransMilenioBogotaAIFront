/** "slot_0" → "Franja 0", 3 → "Franja 3"; otras claves se devuelven tal cual. */
export const slotLabel = (slotKey: string | number): string => {
  const raw = String(slotKey);
  const match = raw.match(/slot_(\d+)/) ?? raw.match(/^(\d+)$/);
  return match ? `Franja ${parseInt(match[1], 10)}` : raw;
};
