import express from "express";
import { Request, Response, NextFunction } from "express"
import { config } from "./config.js";
import { CustomError, BadRequestError, } from './errors.js'

import postgres from "postgres";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { drizzle } from "drizzle-orm/postgres-js";
import { createUser, resetUsers, getUserByEmail } from "./db/queries/users.js";
import { createChirpy, getChirps, getChirpById } from "./db/queries/chirpy.js"
import { NewUser, NewChirpy } from "./db/schema.js"
import { hashPassword, checkPasswordHash, makeJWT, validateJWT, getBearerToken } from "./auth.js"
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


app.post("/api/chirps", express.json(), handleCreateChirpy)
app.get("/api/chirps", handleAllChrips)
app.get("/api/chirps/:chirpId", handleGetChirp);

app.use("/api/healthz", handlerReadiness);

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
    res.header("Content-Type", "application/json");
    const data = req.body;
    const token = getBearerToken(req);
    const userId = validateJWT(token, config.jwtSecret)
    const body = data.body;
    const cleanChrip = CleanChirp(body);
    const chirpy: NewChirpy = { body: cleanChrip, userId: userId };
    const result = await createChirpy(chirpy);
    res.status(201).json(result);
}

async function handleAllChrips(req: Request, res: Response) {

    const allChrips = await getChirps();
    res.send(allChrips);
}

async function handleGetChirp(req: Request, res: Response) {
    let chirpId = req.params.chirpId
    chirpId = String(chirpId)
    const chirp = await getChirpById(chirpId);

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
    const is_password = await checkPasswordHash(password, user.hashed_password);
    if (is_password) {
        const exp = Math.min(
            data.expiresInSeconds || 3600,
            3600
        );
        const token = makeJWT(user.id, exp, config.jwtSecret)
        console.log("Token:", token);
        return res.status(200).json({
            user: user,
            token: token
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

