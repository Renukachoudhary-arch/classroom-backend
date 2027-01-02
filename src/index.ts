import "dotenv/config";
import AgentAPI from "apminsight";
import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express from "express";

import { auth, frontendOrigin } from "./lib/auth.js";
import securityMiddleware from "./middleware/security.js";
import subjectsRouter from "./routes/subject.js";

AgentAPI.config();

const app = express();
const PORT = 8000;

app.use(
  cors({
    origin: frontendOrigin,
    methods: ["GET", "POST", "PUT", "DELETE"], // Specify allowed HTTP methods
    credentials: true, // allow cookies
  })
);

app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());

app.use(securityMiddleware);

app.use("/api/subjects", subjectsRouter);


app.get("/", (req, res) => {
  res.send("Backend server is running!");
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
