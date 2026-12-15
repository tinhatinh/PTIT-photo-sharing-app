const express = require("express");
const User = require("../db/userModel");
const { verifyPassword } = require("../utils/password");
const {
  issueToken,
  getAuthenticatedUserId,
  revokeRequestToken,
  requireAuth,
} = require("../middleware/auth");

const router = express.Router();

/**
 * POST /admin/login
 * Authenticate a user by login_name and password.
 */
router.post("/login", async (request, response) => {
  try {
    const { login_name, password } = request.body || {};

    if (typeof login_name !== "string" || !login_name.trim()) {
      return response.status(400).send("Login name is required.");
    }

    const user = await User.findOne({ login_name: login_name.trim() }).lean();
    if (!user) {
      return response.status(400).send("Invalid login name or password.");
    }

    if (typeof password !== "string" || !verifyPassword(password, user.password)) {
      return response.status(400).send("Invalid login name or password.");
    }

    request.session.user_id = String(user._id);
    const token = issueToken(user._id);

    return response.status(200).json({
      _id: user._id,
      first_name: user.first_name,
      last_name: user.last_name,
      login_name: user.login_name,
      token,
    });
  } catch (error) {
    console.error("Error in POST /admin/login:", error);
    return response.status(500).send("Internal server error during login.");
  }
});

/**
 * POST /admin/logout
 * Clear the logged-in session and revoke any active bearer token.
 */
router.post("/logout", (request, response) => {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return response.status(400).send("No user is currently logged in.");
  }

  revokeRequestToken(request);

  if (request.session && request.session.user_id) {
    return request.session.destroy((error) => {
      if (error) {
        console.error("Error destroying session:", error);
        return response.status(500).send("Unable to log out.");
      }
      response.clearCookie("connect.sid");
      return response.status(200).json({ message: "Logged out successfully." });
    });
  }

  return response.status(200).json({ message: "Logged out successfully." });
});

/**
 * GET /admin/session
 * Return the currently logged-in user summary so page refreshes preserve auth.
 */
router.get("/session", requireAuth, async (request, response) => {
  try {
    const user = await User.findById(request.userId)
      .select("_id first_name last_name login_name")
      .lean();
    if (!user) {
      return response.status(401).send("Session user not found.");
    }
    return response.status(200).json(user);
  } catch (error) {
    console.error("Error in GET /admin/session:", error);
    return response.status(500).send("Internal server error.");
  }
});

module.exports = router;
