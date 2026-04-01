import { FORM_KEY_TO_DEPT } from "../constants/FormKeyDepartment";

export function requireFormDepartment(req, res, next) {
  const formKey = req.params.formKey;
  const requiredDept = FORM_KEY_TO_DEPT[formKey];

  if (!requiredDept) {
    return res.status(404).json({ message: "Unknown formKey" });
  }

  const userDept = req.user?.department;

  // managers can access everything
  const role = req.user?.role;
  if (role === "MANAGER" || role === "MASTER_MANAGER" || role === "ADMIN") {
    return next();
  }
  console.log("requireFormDepartment: userDept =", userDept, ", requiredDept =", requiredDept,formKey);

  if (userDept !== requiredDept) {
    return res.status(403).json({ message: "You cannot access this form" });
  }

  next();
}