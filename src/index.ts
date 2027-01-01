import "dotenv/config";
import express from "express";
import securityMiddleware from "./middleware/security.js";

import { checkDatabaseConnection } from "./db/index.js";
import subjectsRouter from "./routes/subject.js";

const app = express();
const PORT = 8000;

app.use(express.json());

app.use(securityMiddleware);
app.use("/api/subjects", subjectsRouter);

app.get("/", (_req, res) => {
  res.send("Welcome to the classroom API");
});

app.get("/health", async (_req, res) => {
  try {
    const database = await checkDatabaseConnection();
    res.json({
      ok: true,
      database: "connected",
      time: database?.now ?? null,
    });
  } catch (error) {
    console.error("Database health check failed", error);
    res.status(500).json({
      ok: false,
      database: "disconnected",
    });
  }
});

async function start() {
  await checkDatabaseConnection();
  console.log("Connected to Neon");

  app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
