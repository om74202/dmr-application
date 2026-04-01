import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prismaClient.js";

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, department: user.department },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

function cookieOptions() {
  const secure = String(process.env.COOKIE_SECURE || "false") === "true";
  return {
    httpOnly: true,
    secure,
    sameSite: secure ? "none" : "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export async function login(req, res) {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) return res.status(400).json({ message: "username and password required" });

    const user = await prisma.user.findUnique({
      where: { username },
      select: { id: true, username: true, passwordHash: true, role: true, department: true, isActive: true },
    });

    if (!user || !user.isActive) return res.status(401).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: "Invalid credentials" });

    const token = signToken(user);

    res.cookie("access_token", token, cookieOptions());

    return res.json({
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        department: user.department,
      },
      redirectTo: departmentHomePath(user.department, user.role),
    });
  } catch (err) {
    console.error("login error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function me(req, res) {
  // req.user is set by auth middleware
  return res.json({ user: req.user });
}

export async function logout(req, res) {
  const opts = cookieOptions();
  // ✅ clear with matching attributes (important)
  res.clearCookie("access_token", {
    path: "/",
    secure: opts.secure,
    sameSite: opts.sameSite,
  });
  return res.json({ ok: true });
}

export function departmentHomePath(department, role) {
  // adjust routes to match your frontend routing
  if (role === "MANAGER" || role === "MASTER_MANAGER" || role === "ADMIN") return "/management";

  switch (department) {
    case "HR": return "/hr";
    case "SALES": return "/sales";
    case "PURCHASE": return "/purchase";
    case "ACCOUNTS": return "/account/weight";
    case "ELECTRICAL": return "/electrical";
    case "POWER_PLANT": return "/power-plant";
    case "PRODUCTION": return "/main-production";
    case "MANAGEMENT": return "/management";
    default: return "/";
  }
}