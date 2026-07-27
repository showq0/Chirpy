import { describe, it, expect, beforeAll } from "vitest";
import { makeJWT, validateJWT, hashPassword, checkPasswordHash } from "../auth";
import { Request } from "express";
import { getBearerToken } from "../auth";
// describe("Password Hashing", () => {
//     const password1 = "correctPassword123!";
//     const password2 = "anotherPassword456!";
//     let hash1: string;
//     let hash2: string;

//     beforeAll(async () => {
//         hash1 = await hashPassword(password1);
//         hash2 = await hashPassword(password2);
//     });

//     it("should return true for the correct password", async () => {
//         const result = await checkPasswordHash(password1, hash1);
//         expect(result).toBe(true);
//     });
// });

// describe("JWT", () => {
//     const secret = "super-secret";
//     const userID = "ea922893-e022-47cb-b8d9-ab29a1fa6ec1";

//     it("should create and validate a JWT", () => {
//         const token = makeJWT(userID, 3600, secret);
//         const result = validateJWT(token, secret);

//         expect(result).toBe(userID);
//     });

//     it("should reject an expired JWT", () => {
//         const token = makeJWT(userID, -1, secret);

//         expect(() => validateJWT(token, secret)).toThrow();
//     });

//     it("should reject a JWT signed with the wrong secret", () => {
//         const token = makeJWT(userID, 3600, secret);

//         expect(() => validateJWT(token, "wrong-secret")).toThrow();
//     });
// });



describe("getBearerToken", () => {
    it("returns the bearer token", () => {
        const req = {
            get: (header: string) =>
                header === "Authorization"
                    ? "Bearer abc123"
                    : undefined,
        } as Request;

        expect(getBearerToken(req)).toBe("abc123");
    });

    it("throws if header is missing", () => {
        const req = {
            get: () => { }

        } as unknown as Request;

        expect(() => getBearerToken(req)).toThrow();
    });

    it("throws if header is malformed", () => {
        const req = {
            get: (header: string) =>
                header === "Authorization"
                    ? "auth abc123"
                    : undefined,
        } as unknown as Request;

        expect(() => getBearerToken(req)).toThrow();
    });
});