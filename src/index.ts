import express from "express";
import { Request, Response, NextFunction } from "express"
import { config } from "./config.js";
import { CustomError, BadRequestError } from './errors.js'

import postgres from "postgres";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { drizzle } from "drizzle-orm/postgres-js";
import { createUser, resetUsers, getUserByEmail, updateUser, upgradeUserToChirpyRedUser } from "./db/queries/users.js";
import { createChirpy, getChirps, getChirpyById, deleteChirpyById, getChirpsByAuther } from "./db/queries/chirpy.js"
import { NewUser, NewChirpy, NewRefreshTokens } from "./db/schema.js"
import { hashPassword, checkPasswordHash, makeJWT, validateJWT, getBearerToken, makeRefreshToken, getAPIKey } from "./auth.js"
import { createRefreshTocken, getRefreshToken, getUserFromRefreshToken, revokeRefreshToken } from "./db/queries/refreshToken.js"
import { date } from "drizzle-orm/mysql-core";
const migrationClient = postgres(config.db.url, { max: 1 });
await migrate(drizzle(migrationClient), config.db.migrationConfig);

const app = express();
app.use(middlewareLogging);
app.use(express.static("."));
app.use("/app", middlewareMetricsInc, express.static("./src/app"));
app.use("/admin/metrics", handleHomePageCount)
app.post("/admin/reset", handleResetCount)
// app.post("/api/validate_chirp", express.json(), handleValidateChirp)
app.post("/api/users", express.json(), handleCreateUser)
app.post("/api/login", express.json(), handleLogin)
app.post("/api/revoke", express.json(), handleRevoke)

app.post("/api/chirps", express.json(), handleCreateChirpy)
app.get("/api/chirps", handleAllChrips)
app.get("/api/chirps/:chirpId", handleGetChirp);



app.use("/api/healthz", handlerReadiness);


app.post("/api/refresh", handleRefresh)
app.put("/api/users", express.json(), handleUpdateUser)
app.delete("/api/chirps/:chirpId", handleDeleteChirpy)
app.post("/api/polka/webhooks", express.json(), handleWebhook)


app.use(errorHandler);
function handlerReadiness(req: Request, res: Response) {
    res.set("Content-Typ", "text/plain; charset=utf-8");
    res.send("OK");
}

function handleHomePageCount(req: Request, res: Response) {
    res.set("Content-Type", "text/html; charset=utf-8");

    res.send(`
<html>
  <body>
    <h1>Welcome, Chirpy Admin</h1>
    <p>Chirpy has been visited ${config.api.fileserverHits} times!</p>
  </body>
</html>
`);
}
async function handleResetCount(req: Request, res: Response) {
    config.api.fileserverHits = 0;
    if (config.api.platform == "dev") {
        const result = await resetUsers();

    }
    res.send("reset to 0");

}

async function handleCreateChirpy(req: Request, res: Response) {
    let userId: string;

    try {
        const token = getBearerToken(req);
        userId = validateJWT(token, config.jwtSecret);
    } catch (err) {
        res.status(401).json({
            error: "Unauthorized"
        });
        return;
    }

    const cleanChrip = CleanChirp(req.body.body);

    const chirpy: NewChirpy = {
        body: cleanChrip,
        userId: userId
    };

    const result = await createChirpy(chirpy);

    res.status(201).json(result);
}
async function handleAllChrips(req: Request, res: Response) {
    const autherId = req.query.authorId as string | undefined;
    const sort = req.query.sort as string | undefined;
    let Chrips;

    Chrips = await getChirpsByAuther(autherId, sort)
    res.status(200).send(Chrips);
}

async function handleGetChirp(req: Request, res: Response) {
    let chirpId = req.params.chirpId
    chirpId = String(chirpId)
    const chirp = await getChirpyById(chirpId);

    if (!chirp) {
        res.status(404).json({
            error: "Chirp not found"
        });
        return;
    }
    res.status(200).json(chirp);
}

function CleanChirp(data: string) {

    const profane = ["kerfuffle", "sharbert", "Fornax"]
    const length = data.length;
    if (length > 140) {
        throw new BadRequestError("Chirp is too long. Max length is 140");
    }
    let cleanChrip = data;
    for (const word of profane) {
        cleanChrip = cleanChrip.replaceAll(new RegExp(word, "gi"), "****");
    }
    return cleanChrip;
}

async function handleCreateUser(req: Request, res: Response) {
    try {
        const data = req.body;
        const email = data.email;
        const password = data.password;
        if (!email) {
            return res.status(400).json({
                error: "Email is required",
            });
        }
        const hashedPassword = await hashPassword(password)

        const user: NewUser = { email: email, hashed_password: hashedPassword };

        const result = await createUser(user);
        return res.status(201).json(result);
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            error: "Internal Server Error",
        });
    }
}

async function handleLogin(req: Request, res: Response) {
    const data = req.body;
    const email = data.email;
    const password = data.password;
    const user = await getUserByEmail(email);
    console.log(user.hashed_password)

    const is_password = await checkPasswordHash(password, user.hashed_password);
    if (is_password) {

        const token = makeJWT(user.id, 3600, config.jwtSecret)
        console.log("Token:", token);
        const refreshToken = makeRefreshToken();
        const refreshTokenObj: NewRefreshTokens = { userId: user.id, token: refreshToken, expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000) }
        createRefreshTocken(refreshTokenObj);
        return res.status(200).json({
            id: user.id,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
            email: user.email,
            isChirpyRed: user.isChirpyRed,
            token: token,
            refreshToken: refreshToken
        });
    }

    return res.status(401).json({
        error: "Unauthorized"
    });

}
function middlewareLogging(
    req: Request,
    res: Response,
    next: NextFunction
) {
    res.on("finish", () => {
        const statusCode = res.statusCode;

        if (statusCode !== 200) {
            console.log(
                `[NON-OK] ${req.method} ${req.url} - Status: ${statusCode}`
            );
        }
    });

    next();
}
function middlewareMetricsInc(req: Request, res: Response, next: NextFunction) {
    res.on("finish", () => {
        config.api.fileserverHits++;

    });

    next();
}

async function handleRefresh(req: Request, res: Response) {
    const refreshToken = getBearerToken(req);

    const tokenRecord = await getRefreshToken(refreshToken);

    if (!tokenRecord) {
        res.status(401).json({
            error: "Unauthorized"
        });
        return;
    }

    if (tokenRecord.revoked_at !== null) {
        res.status(401).json({
            error: "Unauthorized"
        });
        return;
    }

    if (tokenRecord.expires_at < new Date()) {
        res.status(401).json({
            error: "Unauthorized"
        });
        return;
    }

    const token = makeJWT(
        tokenRecord.userId,
        3600,
        config.jwtSecret
    );

    res.status(200).json({
        token: token
    });
}
async function handleRevoke(req: Request, res: Response) {
    let token: string;

    try {
        token = getBearerToken(req);
    } catch (err) {
        res.status(401).json({
            error: "Unauthorized"
        });
        return;
    }

    await revokeRefreshToken(token);

    res.status(204).send();
}

async function handleUpdateUser(req: Request, res: Response) {
    let userId: string;

    try {
        const token = getBearerToken(req);
        userId = validateJWT(token, config.jwtSecret);

        const hashedPassword = await hashPassword(req.body.password);

        const user: NewUser = {
            email: req.body.email,
            hashed_password: hashedPassword
        };

        await updateUser(user, userId);
        const result = await getUserByEmail(req.body.email);

        return res.status(200).json(result);

    } catch (err) {
        return res.status(401).json({
            error: "Unauthorized"
        });
    }
}
async function handleDeleteChirpy(req: Request, res: Response) {
    let userId: string;

    try {
        const token = getBearerToken(req);
        userId = validateJWT(token, config.jwtSecret);
    } catch (err) {
        return res.status(401).json({
            error: "Unauthorized"
        });
    }

    const chirpyId = String(req.params.chirpId);

    const chirp = await getChirpyById(chirpyId);

    if (!chirp) {
        return res.status(404).json({
            error: "Chirp not found"
        });
    }

    if (chirp.userId !== userId) {
        return res.status(403).json({
            error: "Forbidden"
        });
    }

    await deleteChirpyById(chirpyId);

    return res.status(204).send();
}

async function handleWebhook(req: Request, res: Response) {
    //     {
    //   "event": "user.upgraded",
    //   "data": {
    //     "userId": "3311741c-680c-4546-99f3-fc9efac2036c"
    //   }
    let apiKey: string;
    try {
        apiKey = getAPIKey(req);
    } catch (err) {
        console.error(err);
        return res.sendStatus(401);
    }
    if (config.polkaKey !== apiKey) {
        return res.sendStatus(401);
    }
    const event = req.body.event
    if (event !== "user.upgraded") {
        return res.sendStatus(204);
    }

    try {
        const userId = req.body.data.userId;

        await upgradeUserToChirpyRedUser(userId);

        return res.sendStatus(204);
    } catch {
        return res.sendStatus(404);
    }
}
export function errorHandler(
    err: Error,
    req: Request,
    res: Response,
    next: NextFunction) {
    console.error(err.message);

    if (err instanceof CustomError) {
        return res.status(err.statusCode).json({
            error: err.message,
        });
    }
    res.status(500).json({
        "error": "Something went wrong on our end",
    });
}
app.listen(config.api.port, () => {
    console.log(`Server is running on port ${config.api.port}`);
});

