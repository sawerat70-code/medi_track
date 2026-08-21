const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const User = require("../models/User");
const protect = require("../middleware/auth");

const router = express.Router();

/**
 * TASK 3.1 - One cookieOptions object, reused by register, login AND logout.
 * If clearCookie() is called with different options the browser keeps the cookie.
 *
 *   httpOnly : true
 *   secure   : true only in production
 *   sameSite : "lax" in development
 *   maxAge   : 7 days in MILLISECONDS
 */
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

// The response body carries the user only - never the token.
const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
});

/**
 * TASK 3.2 - POST /api/auth/register
 *   - reject a duplicate email with 400
 *   - hash the password with bcrypt (10 rounds)
 *   - create the user
 *   - res.cookie("token", signToken(user), cookieOptions).status(201).json({ user: publicUser(user) })
 */
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (await User.findOne({ email })) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hash });

    return res
      .cookie("token", signToken(user), cookieOptions)
      .status(201)
      .json({ user: publicUser(user) });
  } catch (error) {
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * TASK 3.3 - POST /api/auth/login
 *   - findOne({ email }).select("+password")   <- required because select:false
 *   - bcrypt.compare
 *   - ONE message, "Invalid credentials", for both a wrong email and a wrong password
 *   - same three closing lines as register, but status 200
 */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+password");
    const ok = user && (await bcrypt.compare(password, user.password));

    if (!ok) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    return res
      .cookie("token", signToken(user), cookieOptions)
      .status(200)
      .json({ user: publicUser(user) });
  } catch (error) {
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * TASK 4.2 - GET /api/auth/me   (protected)
 * Rebuilds the session after a hard refresh: 200 = restore, 401 = show /login.
 */
router.get("/me", protect, async (req, res) => {
 const user=await User.findById(req.user.id);
 if(!user) return res.status(401).json({message:"no user found"});
 res.json({user:publicUser(user)});
});

/**
 * TASK 4.3 - POST /api/auth/logout
 * Only the server can delete an HttpOnly cookie. Pass the SAME cookieOptions.
 */
router.post("/logout", (req, res) => {
  return res.clearCookie("token", cookieOptions).status(200).json({ message: "Logged out" });
});

/**
 * TASK 8.2 (BONUS) - POST /api/auth/forgot-password
 *   - always answer with the same generic message, whether or not the email exists
 *   - raw token: crypto.randomBytes(32).toString("hex")
 *   - store ONLY the sha256 hash of it, plus a 15 minute expiry
 *   - "email" the link by console.log-ing `${process.env.CLIENT_URL}/reset/${raw}`
 */
router.post("/forgot-password", async (req, res) => {
  const generic = { msg: "If that email exists, a reset link was sent" };
const user =await User.findOne({email:req.body.email});
if(user){
  const raw =crypto.randomBytes(32).toString("hex");
  user.resetTokenHash=crypto.createHash("sha256").update(raw).digest("hex");
  user.resetTokenExpires=Date.now()+15*60*1000;
  await user.save();
  console.log(`Reset link: ${process.env.CLIENT_URL}/reset/${raw}`); 
}

res.json(generic);
});

/**
 * TASK 8.3 (BONUS) - POST /api/auth/reset-password/:raw
 *   - hash req.params.raw and look the user up by resetTokenHash
 *   - the query must also require resetTokenExpires: { $gt: Date.now() }
 *   - re-hash the new password, then clear both reset fields
 */
router.post("/reset-password/:raw", async (req, res) => {
  const hash = crypto.createHash("sha256").update(req.params.raw).digest("hex");
  const user = await User.findOne({
    resetTokenHash: hash,
    resetTokenExpires: { $gt: Date.now() },
  });
  if (!user) return res.status(400).json({ msg: "Invalid or expired link" });

  user.password = await bcrypt.hash(req.body.password, 10);
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  await user.save();
  res.json({ msg: "Password updated" });
});

module.exports = router;
