import "dotenv/config";
import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import { requireAuth } from "./middleware/requireAuth";
import { tripsRouter } from "./routes/trips";
import { bookingsRouter } from "./routes/bookings";

const app = express();

app.use(cors());
app.use(express.json());
app.use(clerkMiddleware());

// Routes
app.use("/trips", requireAuth, tripsRouter);
app.use("/bookings", requireAuth, bookingsRouter);

// Healthcheck endpoint
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Waka2Gether Server running on port ${PORT}`);
});
