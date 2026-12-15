const crypto = require("crypto");

/**
 * Hash a plaintext password using scrypt with a random 16-byte salt.
 * Format: "scrypt:<saltHex>:<derivedKeyHex>"
 */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derivedKey}`;
}

/**
 * Verify a plaintext password against a stored hash (or legacy plaintext string).
 */
function verifyPassword(password, storedPassword) {
  if (typeof password !== "string" || typeof storedPassword !== "string") {
    return false;
  }

  if (storedPassword.startsWith("scrypt:")) {
    const parts = storedPassword.split(":");
    if (parts.length !== 3) {
      return false;
    }
    const [, salt, keyHex] = parts;
    const derivedKey = crypto.scryptSync(password, salt, 64);
    const storedKey = Buffer.from(keyHex, "hex");
    if (derivedKey.length !== storedKey.length) {
      return false;
    }
    return crypto.timingSafeEqual(derivedKey, storedKey);
  }

  return password === storedPassword;
}

module.exports = {
  hashPassword,
  verifyPassword,
};
