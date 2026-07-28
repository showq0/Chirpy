import { db } from "../index.js";
import { NewRefreshTokens, refresh_tokens, users } from "../schema.js";
import { eq } from "drizzle-orm";
export async function createRefreshTocken(refreshTokens: NewRefreshTokens) {
    const [result] = await db
        .insert(refresh_tokens)
        .values(refreshTokens)
        .onConflictDoNothing()
        .returning();
    return result;
}


export async function getRefreshToken(token: string) {
    const result = await db
        .select()
        .from(refresh_tokens)
        .where(eq(refresh_tokens.token, token));

    return result[0];
}

export async function getUserFromRefreshToken(token: string) {
    const [result] = await db.select({
        id: users.id,
        email: users.email,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
        isChirpyRed: users.isChirpyRed

    }).from(users).innerJoin(refresh_tokens, eq(users.id, refresh_tokens.userId)).where(eq(refresh_tokens.token, token)).limit(1);
    return result
}

export async function revokeRefreshToken(token: string) {
    await db.update(refresh_tokens).set({ revoked_at: new Date() }).where(eq(refresh_tokens.token, token));
    return;
}