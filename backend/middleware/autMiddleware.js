// middleware/fakeAuth.js
export function fakeAuth(req, _res, next) {
  const raw = req.headers["x-user"];
  if (!raw) {
    req.user = null;
    return next();
  }

  try {
    req.user = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    req.user = null;
  }

  next();
}