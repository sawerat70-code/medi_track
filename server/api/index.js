require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin:process.env.CLIENT_URL,
  credentials:true,
}));

// TODO (Task 1.4): register cookieParser()
// TODO (Task 1.4): register cors() with the exact origin and credentials: true

// TASK 9 (BONUS) - hardening
// TODO (Task 9.1): app.use(helmet());
// TODO (Task 9.2): rate-limit /api/auth with express-rate-limit
// TODO (Task 9.3): app.use(mongoSanitize()) to block NoSQL injection
const helmet=require("helmet");
const rateLimit=require("express-rate-limit");
const mongoSanitize=require("express-mongo-sanitize");
app.use(helmet());
app.use("/aoi/auth",rateLimit({windoeMs:15*60*1000,max:20}));
app.use(mongoSanitize());
app.get("/api/health", (req, res) => res.json({ ok: true }));

app.use("/api/auth", require("./routes/auth"));
app.use("/api/appointments", require("./routes/appointments"));
app.use("/api/staff", require("./routes/staff"));

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
  })
  .catch((err) => console.error("MongoDB connection failed:", err.message));

  module.exports=app;