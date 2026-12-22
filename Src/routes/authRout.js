const express = require("express");
const bcrypt = require("bcrypt");
const User = require("../models/user");
const { validateSignUpData } = require("../utils/validation");
const { userAuth } = require("../middlewares/auth");
const { authCookieOptions } = require("../utils/cookies");

const authRouter = express.Router();

const safeUser = (user) => ({
  _id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  emailId: user.emailId,
  age: user.age,
  gender: user.gender,
  isPremium: user.isPremium,
  membershipType: user.membershipType,
  photoUrl: user.photoUrl,
  about: user.about,
  hobbies: user.hobbies,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// Sign up
 authRouter.post("/signup", async (req, res) => {
  try {
    validateSignUpData(req);
    const { firstName, lastName, emailId, password } = req.body;
    const normalizedEmail = emailId.trim().toLowerCase();

    if (await User.exists({ emailId: normalizedEmail })) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      firstName,
      lastName,
      emailId: normalizedEmail,
      password: passwordHash,
    });

    // getJWT() is async; await it before writing the cookie.
    const token = await user.getJWT();
    res.cookie("token", token, authCookieOptions());

    return res.status(201).json({
      message: "User added successfully",
      data: safeUser(user),
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

// Log in
 authRouter.post("/login", async (req, res) => {
  try {
    const { emailId, password } = req.body || {};
    if (!emailId || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ emailId: emailId.trim().toLowerCase() });
    if (!user || !(await user.validatePassword(password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // getJWT() is async; await it before writing the cookie.
    const token = await user.getJWT();
    res.cookie("token", token, authCookieOptions());

    return res.json({ data: safeUser(user) });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Unable to log in" });
  }
});

// Log out: do not require a valid token just to clear the browser cookie.
 authRouter.post("/logout", (_req, res) => {
  const options = authCookieOptions();
  delete options.maxAge;
  res.clearCookie("token", options);
  return res.status(200).json({ message: "Logged out successfully" });
});

// Return the currently authenticated user's safe profile.
authRouter.get("/me", userAuth, (req, res) => {
  return res.status(200).json({ data: safeUser(req.user) });
});

module.exports = authRouter;
