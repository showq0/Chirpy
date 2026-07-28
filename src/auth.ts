import argon2 from "argon2";
import jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";
import { Request } from "express";
import { randomBytes } from 'node:crypto';


type payload = Pick<JwtPayload, "iss" | "sub" | "iat" | "exp">;


export async function hashPassword(password: string): Promise<string> {
    const hash = await argon2.hash(password);

    return hash;
}


export async function checkPasswordHash(password: string, hash: string): Promise<boolean> {
    const isvalid = await argon2.verify(hash, password);

    return isvalid;
}


export function makeJWT(userID: string, expiresIn: number, secret: string): string {
    const tokenTime = Math.floor(Date.now() / 1000)
    var token = jwt.sign({ iss: "chirpy", sub: userID, iat: tokenTime, exp: tokenTime + expiresIn, }, secret);

    return token
}

export function validateJWT(tokenString: string, secret: string): string {
    try {
        const decoded = jwt.verify(tokenString, secret);

        if (typeof decoded === "string" || !decoded.sub) {
            throw new Error("Invalid token payload");
        }

        return decoded.sub;

    } catch (err) {
        throw new Error(" token is invalid or has expired.  ")
    }

}



export function getBearerToken(req: Request): string {
    const authHeader = req.get("Authorization");
    //authHeader:  Bearer <token>
    if (!authHeader) {
        throw new Error("Authorization header missing");
    }

    const [scheme, token] = authHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
        throw new Error("Invalid authorization header");
    }

    return token;
}


export function makeRefreshToken() {
    return randomBytes(256).toString("hex");
}

export function getAPIKey(req: Request): string {
    const authHeader = req.get("Authorization");

    if (!authHeader) {
        throw new Error("Authorization header missing");
    }

    const [scheme, apiKey] = authHeader.split(" ");

    if (scheme !== "ApiKey" || !apiKey) {
        throw new Error("Invalid authorization header");
    }

    return apiKey;
}