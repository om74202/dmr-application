export function departmentHomePath(department, role) {
  if (role === "MANAGER" || role === "MASTER_MANAGER" || role === "ADMIN") {
    return "/management";
  }

  switch (department) {
    case "HR": return "/hr";
    case "SALES": return "/sales";
    case "PURCHASE": return "/purchase";
    case "ACCOUNTS": return "/account/weight";
    case "ELECTRICAL": return "/electrical";
    case "POWER_PLANT": return "/power-plant";
    case "PRODUCTION": return "/main-production";
    case "MANAGEMENT": return "/management";
    default: return "/hr";
  }
}