import { db } from "../index.js";
import { NewChirpy, chirps } from "../schema.js";
import { eq } from "drizzle-orm";

export async function createChirpy(chirpy: NewChirpy) {
    const [result] = await db
        .insert(chirps)
        .values(chirpy)
        .onConflictDoNothing()
        .returning();
    return result;
}

export async function resetchirpy() {
    const [result] = await db.delete(chirps);
    return result;
}
export async function getChirps() {
    const allChirps = await db.select().from(chirps).orderBy(chirps.createdAt);
    return allChirps;
}
export async function getChirpById(id: string) {
    const [chirpy] = await db.select().from(chirps).where(eq(chirps.id, id)).limit(1);
    return chirpy
}