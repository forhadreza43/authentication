import { Router } from 'express';
import {
   registerHandler,
   loginHandler,
   verifyEmailHandler,
   refreshHandler,
   logOutHandler,
   forgetPasswordHandler,
   resetPasswordHandler,
   googleAuthStartHandler,
   googleAuthCallbackHandler,
} from '../controllers/auth/auth.controller';
const router = Router();

router.post('/register', registerHandler);
router.post('/login', loginHandler);
router.post('/refresh', refreshHandler);
router.get('/verify-email', verifyEmailHandler);
router.post('/logout', logOutHandler);
router.post('/forget-password', forgetPasswordHandler);
router.post('/reset-password', resetPasswordHandler);
router.get('/google', googleAuthStartHandler);
router.get('/google/callback', googleAuthCallbackHandler);

export default router;
