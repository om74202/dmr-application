import jwt from "jsonwebtoken";
import { prisma } from "../lib/prismaClient.js";

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.access_token;
    if (!token) return res.status(401).json({ message: "Not authenticated" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // decoded: { sub, role, department, iat, exp }

    // Optional but recommended: load user from DB (so deactivated users stop working)
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, username: true, role: true, department: true, isActive: true },
    });

    if (!user || !user.isActive) return res.status(401).json({ message: "Account disabled" });

    req.user = user;
    next();
  } catch (e) {
    return res.status(401).json({ message: "Invalid/expired token" });
  }
}