import test from "node:test";
import assert from "node:assert/strict";
import { addVisit, syncPending } from "../src/storage.js";
const memory = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = v) };
};
test("a failed sync stays queued and retries successfully", async () => {
  const store = memory();
  const visit = addVisit({
    shopName: "Corner Shop",
    outcome: "Order placed",
    note: "",
  });
  let calls = 0;
  const failed = await syncPending(
    [visit],
    async () => {
      calls++;
      throw new Error("offline");
    },
    store,
  );
  assert.equal(failed[0].syncStatus, "failed");
  assert.equal(failed[0].attempts, 1);
  const synced = await syncPending(
    failed,
    async () => {
      calls++;
    },
    store,
  );
  assert.equal(synced[0].syncStatus, "synced");
  assert.equal(synced[0].attempts, 2);
  assert.equal(calls, 2);
});
