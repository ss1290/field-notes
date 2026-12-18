const KEY = "field-notes.visits";
export async function loadVisits(storage) {
  try {
    return JSON.parse((await storage.getItem(KEY)) || "[]");
  } catch {
    return [];
  }
}
export async function saveVisits(visits, storage) {
  await storage.setItem(KEY, JSON.stringify(visits));
}
export function addVisit(input, now = new Date()) {
  return {
    id: `${now.getTime()}-${Math.random()}`,
    ...input,
    createdAt: now.toISOString(),
    syncStatus: "pending",
    attempts: 0,
  };
}
export async function syncPending(visits, send, storage) {
  const next = visits.map((v) => ({ ...v }));
  for (const visit of next.filter((v) => v.syncStatus !== "synced")) {
    visit.attempts += 1;
    try {
      await send(visit);
      visit.syncStatus = "synced";
      delete visit.lastError;
    } catch (e) {
      visit.syncStatus = "failed";
      visit.lastError = e.message || "Could not sync";
    }
  }
  await saveVisits(next, storage);
  return next;
}
