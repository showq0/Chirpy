import { db } from "../index.js";
import { NewChirpy, chirps } from "../schema.js";
import { eq, desc, asc } from "drizzle-orm";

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
export async function getChirpyById(id: string) {
    const [chirpy] = await db.select().from(chirps).where(eq(chirps.id, id)).limit(1);
    return chirpy
}

export async function deleteChirpyById(chirpyId: string) {

    const result = db.delete(chirps).where(eq(chirps.id, chirpyId)).returning();


    return result
}
export async function getChirpsByAuther(id?: string, sort?: string) {

    let result;
    const order = sort === "desc"
        ? desc(chirps.createdAt)
        : asc(chirps.createdAt);

    if (id == undefined) {
        result = await db.select().from(chirps).orderBy(order);
    }
    else {
        result = await db.select().from(chirps).where(eq(chirps.userId, id)).orderBy(order);

    }
    return result
}
