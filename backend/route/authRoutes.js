import { Router } from "express";
import { login, me, logout } from "../middleware/auth.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { createUser, listUsers } from "../controller/user.js";
// import { requireAuth } from "../middleware/auth.js";
const router = Router();

router.post("/login", login);
router.post("/logout", logout);
router.get("/me",requireAuth, me);
router.get("/users", listUsers);
router.post("/users", createUser);

export default router;