const isProduction = process.env.NODE_ENV === "production";

const authCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction,
  // SameSite=None is required for cross-site cookies in production
  // when the frontend and API are hosted on different domains.
  sameSite: isProduction ? "none" : "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

module.exports = { authCookieOptions };
