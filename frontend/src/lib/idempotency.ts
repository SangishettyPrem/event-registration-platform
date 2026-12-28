export function getOrCreateAttemptKey(registrationId: number | string): string {
  const storageKey = `rzp_idem_initiate_${registrationId}`;

  if (typeof window === "undefined") return crypto.randomUUID();

  const existing = window.sessionStorage.getItem(storageKey);
  if (existing) return existing;

  const created = crypto.randomUUID();
  window.sessionStorage.setItem(storageKey, created);
  return created;
}

export function clearIdempotencyKey(registrationId: number | string): void {
  const storageKey = `rzp_idem_initiate_${registrationId}`;

  if (typeof window != "undefined") {
    window.sessionStorage.removeItem(storageKey);
  }
}
