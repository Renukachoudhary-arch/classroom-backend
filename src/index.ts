import "dotenv/config";
import cors from "cors";
import express from "express";
import securityMiddleware from "./middleware/security.js";
import { checkDatabaseConnection } from "./db/index.js";
import subjectsRouter from "./routes/subject.js";

const app = express();
const PORT = Number(process.env.PORT || 8000);

if (process.env.FRONTEND_URL) {
  app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
}
app.use(express.json());
app.use("/api/subjects", securityMiddleware, subjectsRouter);

app.get("/", (_req, res) => {
  res.send("Welcome to the classroom API");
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

async function start() {
  await checkDatabaseConnection();
  console.log("Connected to Neon");
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

start().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
