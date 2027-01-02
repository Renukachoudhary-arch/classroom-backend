import "dotenv/config";
import AgentAPI from "apminsight";
import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express from "express";

import { checkDatabaseConnection } from "./db/index.js";
import { auth, frontendOrigin } from "./lib/auth.js";
import securityMiddleware from "./middleware/security.js";
import subjectsRouter from "./routes/subject.js";
import usersRouter from "./routes/users.js";
import classesRouter from "./routes/classes.js";

AgentAPI.config();

const app = express();
const PORT = Number(process.env.PORT || 8000);

app.use(cors({
  origin: frontendOrigin,
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true,
}));
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());

app.use("/api/subjects", subjectsRouter);
app.use("/api/users", usersRouter);
app.use("/api/classes", classesRouter);

app.use(securityMiddleware);

app.get("/", (_req, res) => {
  res.send("Backend server is running!");
});

app.get("/health", async (_req, res) => {
  try {
    const database = await checkDatabaseConnection();
    res.json({ ok: true, database: "connected", time: database?.now ?? null });
  } catch (error) {
    console.error("Database health check failed", error);
    res.status(500).json({ ok: false, database: "disconnected" });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server listening on port ${PORT}`);
});
