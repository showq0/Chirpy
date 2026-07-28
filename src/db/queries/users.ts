import { db } from "../index.js";
import { NewUser, users } from "../schema.js";
import { eq } from "drizzle-orm";

export async function createUser(user: NewUser) {
    const [result] = await db
        .insert(users)
        .values(user)
        .onConflictDoNothing()
        .returning();
    return result;
}

export async function resetUsers() {
    const [result] = await db.delete(users);
    return result;
}

export async function getUserByEmail(email: string) {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user
}

export async function updateUser(user: NewUser, user_id: string) {
    await db.update(users).set(user).where(eq(users.id, user_id));

    const [result] = await db.select().from(users);
    return result
}
export async function upgradeUserToChirpyRedUser(userId: string) {
    const result = await db.update(users).set({ isChirpyRed: true }).where(eq(users.id, userId)).returning();
    return result;

}

