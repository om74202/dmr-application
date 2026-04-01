import bcrypt from "bcrypt";
import { prisma } from "../lib/prismaClient";

/**
 * Create User
 * Body:
 * {
 *   username: string,
 *   email?: string,
 *   password: string,
 *   role?: "USER"|"MANAGER"|"MASTER_MANAGER"|"ADMIN",
 *   department: "HR"|"SALES"|"PURCHASE"|"ACCOUNTS"|"ELECTRICAL"|"POWER_PLANT"|"PRODUCTION"|"MANAGEMENT",
 *   isActive?: boolean
 * }
 */
export async function createUser(req, res) {
  try {
    const { username, email, password, role, department, isActive } = req.body || {};

    if (!username || typeof username !== "string") {
      return res.status(400).json({ message: "username is required" });
    }
    if (!password || typeof password !== "string" || password.length < 4) {
      return res.status(400).json({ message: "password is required (min 4 chars)" });
    }
    if (!department || typeof department !== "string") {
      return res.status(400).json({ message: "department is required" });
    }

    // Check duplicates
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { username },
          ...(email ? [{ email }] : []),
        ],
      },
      select: { id: true },
    });
    if (existing) {
      return res.status(409).json({ message: "User already exists (username/email)" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        username,
        email: email || null,
        passwordHash,
        role: role || "USER",
        department,
        isActive: typeof isActive === "boolean" ? isActive : true,
      },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        department: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.status(201).json({ user });
  } catch (err) {
    // Prisma unique error safety (in case race condition)
    if (err?.code === "P2002") {
      return res.status(409).json({ message: "User already exists (unique constraint)" });
    }
    console.error("createUser error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * Update User (username/email/role/department + optional password)
 * Params: :id
 * Body:
 * {
 *   username?: string,
 *   email?: string|null,
 *   password?: string,
 *   role?: Role,
 *   department?: Department
 * }
 */
export async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const { username, email, password, role, department } = req.body || {};

    if (!id) return res.status(400).json({ message: "id param required" });

    const existing = await prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) return res.status(404).json({ message: "User not found" });

    const data = {};

    if (username !== undefined) {
      if (typeof username !== "string" || !username.trim()) {
        return res.status(400).json({ message: "username must be a non-empty string" });
      }
      data.username = username.trim();
    }

    if (email !== undefined) {
      if (email === null || email === "") data.email = null;
      else {
        if (typeof email !== "string") {
          return res.status(400).json({ message: "email must be a string" });
        }
        data.email = email.trim();
      }
    }

    if (role !== undefined) {
      if (typeof role !== "string") {
        return res.status(400).json({ message: "role must be a string" });
      }
      data.role = role;
    }

    if (department !== undefined) {
      if (typeof department !== "string") {
        return res.status(400).json({ message: "department must be a string" });
      }
      data.department = department;
    }

    if (password !== undefined) {
      if (typeof password !== "string" || password.length < 4) {
        return res.status(400).json({ message: "password must be at least 4 chars" });
      }
      data.passwordHash = await bcrypt.hash(password, 10);
    }

    const user = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        department: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.json({ user });
  } catch (err) {
    if (err?.code === "P2002") {
      return res.status(409).json({ message: "Username/email already taken" });
    }
    console.error("updateUser error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * Deactivate User
 * Params: :id
 */
export async function deactivateUser(req, res) {
  return setUserActive(req, res, false);
}

/**
 * Activate User
 * Params: :id
 */
export async function activateUser(req, res) {
  return setUserActive(req, res, true);
}

async function setUserActive(req, res, nextActive) {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ message: "id param required" });

    const user = await prisma.user.update({
      where: { id },
      data: { isActive: nextActive },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        department: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.json({ user });
  } catch (err) {
    // Prisma throws if record missing
    if (err?.code === "P2025") return res.status(404).json({ message: "User not found" });
    console.error("setUserActive error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// GET /users
export async function listUsers(req, res) {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        department: true,
        isActive: true,
        createdAt: true,
      },
    });

    return res.json({ users });
  } catch (err) {
    console.error("listUsers error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}