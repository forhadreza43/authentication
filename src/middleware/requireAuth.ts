import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/token';
import { User } from '../models/user.model';

const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
   const authHeader = req.headers.authorization;
   if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized' });
   }
   const token = authHeader.split(' ')[1];
   if (!token) {
      return res.status(401).json({ message: 'Token not provided' });
   }
   try {
      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub);
      if (!user) {
         return res.status(401).json({ message: 'User not found' });
      }
      if (user.tokenVersion !== payload.tokenVersion) {
         return res.status(401).json({ message: 'Token has been revoked' });
      }
      const authReq = req as any;
      authReq.user = {
         id: user._id,
         role: user.role,
         name: user.name,
         email: user.email,
         isEmailVerified: user.isEmailVerified,
      };
      next();
   } catch (error) {
      return res.status(401).json({ message: 'Invalid or expired token' });
   }
};

export default requireAuth;
