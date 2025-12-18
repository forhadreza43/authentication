import { Router } from 'express';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';
import { User } from '../models/user.model';
const router = Router();

// Sample user route
router.get('/users', requireAuth, requireRole('admin'), async(req, res) => {
   try {
      const users = await User.find({}).sort({ createdAt: -1 });
      res.json(users);
   } catch (error) {
      res.status(500).json({ message: 'Server error' });      
   }
});

export default router;
