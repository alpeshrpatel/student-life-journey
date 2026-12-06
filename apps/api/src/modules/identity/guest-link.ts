import { eq } from "drizzle-orm";
import type { Db } from "../../infra/db/client.js";
import {
  aiCall,
  conversation,
  feedback,
  housingOption,
  pastPlan,
  plan,
  profile,
  relocationProfile,
  savedPlace,
  task,
} from "../../infra/db/schema/index.js";

/**
 * A guest signed in to a real account ("Save my plan"): hand the guest's plan to that account.
 * An account that already has a plan of its own keeps it and the guest's copy stays behind (the
 * retention job removes it); two plans are never merged.
 */
export async function moveGuestData(
  db: Db,
  guestId: string,
  accountId: string,
): Promise<{ moved: boolean }> {
  if (guestId === accountId) return { moved: false };
  const existing = await db
    .select({ id: relocationProfile.userId })
    .from(relocationProfile)
    .where(eq(relocationProfile.userId, accountId))
    .limit(1);
  if (existing.length > 0) return { moved: false };
  const to = { userId: accountId };
  await db.batch([
    // A new account may already have empty defaults; the guest's settings replace them.
    db.delete(profile).where(eq(profile.userId, accountId)),
    db.update(profile).set(to).where(eq(profile.userId, guestId)),
    db.update(relocationProfile).set(to).where(eq(relocationProfile.userId, guestId)),
    db.update(plan).set(to).where(eq(plan.userId, guestId)),
    db.update(task).set(to).where(eq(task.userId, guestId)),
    db.update(pastPlan).set(to).where(eq(pastPlan.userId, guestId)),
    db.update(housingOption).set(to).where(eq(housingOption.userId, guestId)),
    db.update(savedPlace).set(to).where(eq(savedPlace.userId, guestId)),
    db.update(conversation).set(to).where(eq(conversation.userId, guestId)),
    db.update(feedback).set(to).where(eq(feedback.userId, guestId)),
    db.update(aiCall).set(to).where(eq(aiCall.userId, guestId)),
  ]);
  return { moved: true };
}
