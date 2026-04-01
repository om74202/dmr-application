// middleware/guards.js

export function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    const role = req.user?.role;
    if (!role) return res.status(401).json({ message: "Not authenticated" });

    if (!allowedRoles.includes(role)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    next();
  };
}

export function requireDepartments(...allowedDepts) {
  return (req, res, next) => {
    const dept = req.user?.department;
    if (!dept) return res.status(401).json({ message: "Not authenticated" });

    if (!allowedDepts.includes(dept)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    next();
  };
}