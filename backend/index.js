import "dotenv/config";
import express from "express";
import cors from "cors";

// import userRoutes from "./routes/user.routes.js";
import formsRoutes from "./route/formSubmission.js";
import authRoute from "./route/authRoutes.js";

import { prisma } from "./lib/prismaClient.js";
import cookieParser from "cookie-parser";
import { requireAuth } from "./middleware/requireAuth.js";
const allowedOrigins = [
  "http://localhost:5173",  // Vite
  "http://localhost:3001",  // if you use another port for frontend dev 
  process.env.FRONTEND_URL, // production
].filter(Boolean);

const app = express();
app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true); // allow Postman/curl
    if (allowedOrigins.includes(origin)) return cb(null, true);
    return cb(new Error("Not allowed by CORS"));
  },
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));

app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/forms", requireAuth, formsRoutes);
app.use('/auth',authRoute)

const PORT = Number(process.env.PORT || 3000);
const server = app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});

async function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down...`);
    // ✅ Failsafe: force exit if graceful shutdown hangs
  const force = setTimeout(() => {
    console.error("Force shutdown after 10s");
    process.exit(1);
  }, 10_000);
  force.unref();
  server.close(async () => {
    try {
      await prisma.$disconnect();
      console.log("Prisma disconnected. Bye!");
      process.exit(0);
    } catch (err) {
      console.error("Error during shutdown:", err);
      process.exit(1);
    }
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));