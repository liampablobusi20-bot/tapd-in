import { applyConfigPatch, getConfig } from "@/lib/inbox/config-store";
import { isRemoved, type RemovedPerson } from "@/lib/inbox/config";

// Adding someone to the text list again lifts an earlier removal of them.
export async function allowAgain(ownerId: string, people: { name: string; handle: string }[]): Promise<void> {
  const removed = (await getConfig(ownerId)).removedPeople;
  if (removed.length === 0) return;
  const added = (p: RemovedPerson) => people.some((a) => isRemoved([p], { name: a.name, address: a.handle }));
  const left = removed.filter((p) => !added(p));
  if (left.length === removed.length) return;
  await applyConfigPatch(ownerId, { removedPeople: left }, "customer", "Added a removed person again", { log: false });
}
