export const sessionDuration = 8 * 60 * 60 * 1000;

export function validUntil(until) {
  const now = Date.now();
  return Number.isSafeInteger(until) && until > now && until <= now + sessionDuration;
}
