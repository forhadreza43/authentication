import { Router } from "express";
import requireAuth from "../middleware/requireAuth";
const router = Router();

// Sample user route
router.get("/me", requireAuth, (req, res) => {
  const authReq = req as any;
  res.json(authReq.user);
});


export default router;