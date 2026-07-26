import express from "express";
import { Request, Response } from "express";
const app = express();
// app.use(express.static("."));

app.use("/app", express.static("./src/app"));

app.use("/healthz", handlerReadiness)

function handlerReadiness(req: Request, res: Response) {
    res.set("Content-Type", "text/plain; charset=utf-8");
    res.send("OK");
}
app.listen(8080, () => {
    console.log("Server is running on port 8080");
});