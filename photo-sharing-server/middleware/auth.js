const jwt = require("jsonwebtoken");

const JWT_SECRET =
  process.env.JWT_SECRET || "photo-sharing-app-dev-jwt-secret-change-in-prod";
const TOKEN_EXPIRES_IN = "24h";

// Track explicitly logged-out JWTs so POST /admin/logout invalidates them immediately.
const revokedTokens = new Set();

function extractBearerToken(request) {
  const authHeader = request.headers.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function issueToken(userId) {
  return jwt.sign({ user_id: String(userId) }, JWT_SECRET, {
    expiresIn: TOKEN_EXPIRES_IN,
  });
}

function getAuthenticatedUserId(request) {
  if (request.session && request.session.user_id) {
    return String(request.session.user_id);
  }

  const token = extractBearerToken(request);
  if (token && !revokedTokens.has(token)) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      if (decoded && decoded.user_id) {
        return String(decoded.user_id);
      }
    } catch (error) {
      return null;
    }
  }

  return null;
}

function revokeRequestToken(request) {
  const token = extractBearerToken(request);
  if (token) {
    revokedTokens.add(token);
  }
}

function requireAuth(request, response, next) {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return response
      .status(401)
      .json({ message: "Unauthorized: please log in first." });
  }
  request.userId = userId;
  return next();
}

module.exports = {
  issueToken,
  getAuthenticatedUserId,
  revokeRequestToken,
  requireAuth,
};
