import type { Request, Response } from 'express';
import { loginSchema, registerSchema } from '../../schema/auth.schema';
import { User } from '../../models/user.model';
import { comparePassword, hashPassword } from '../../utils/hash';
import { sendEmail } from '../../utils/email';
import { render } from '@react-email/render';
import EmailVerification from '../../utils/EmailVerification';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { generateAccessToken, generateRefreshToken } from '../../utils/token';
import { verifyRefreshToken } from '../../utils/token';
import crypto from 'crypto';
import PasswordResetEmail from '../../utils/PasswordResetEmail';
import { OAuth2Client } from 'google-auth-library';
import { authenticator } from 'otplib';

const registerHandler = async (req: Request, res: Response) => {
   try {
      const result = registerSchema.safeParse(req.body);
      if (!result.success) {
         return res.status(400).json({
            message: 'Invalid input',
            errors: z.treeifyError(result.error),
         });
      }
      const { email, password, name } = result.data;
      const normalizedEmail = email.toLowerCase().trim();

      const userExist = await User.findOne({ email: normalizedEmail });
      if (userExist) {
         return res.status(409).json({ message: 'Email already in use' });
      }

      const hashedPassword = await hashPassword(password);
      const newUser = {
         email: normalizedEmail,
         password: hashedPassword,
         name,
      };

      const createdUser = await User.create(newUser);

      const verificationToken = jwt.sign(
         { sub: createdUser?._id },
         process.env.JWT_ACCESS_SECRET!,
         {
            expiresIn: '10m',
         }
      );

      const verificationUrl = `${process.env.API_URL}/auth/verify-email?token=${verificationToken}`;

      const html = await render(
         EmailVerification({
            userName: name,
            verificationUrl,
            companyName: 'MyApp',
         })
      );

      const { data, error } = await sendEmail(
         normalizedEmail,
         'Verify your email',
         html
      );

      if (error) {
         console.error('Error sending email:', error);
      }

      return res
         .status(201)
         .json({ message: 'User registered successfully', createdUser });
   } catch (error) {
      return res.status(500).json({ message: 'Internal server error' });
   }
};

const verifyEmailHandler = async (req: Request, res: Response) => {
   const token = req.query.token as string;
   if (!token) {
      return res.status(400).json({ message: 'Invalid or missing token' });
   }
   try {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET!) as {
         sub: string;
      };

      const userId = decoded.sub;
      const user = await User.findById(userId);

      if (!user) {
         return res.status(404).json({ message: 'User not found' });
      }
      if (user.isEmailVerified) {
         return res.status(400).json({ message: 'Email already verified' });
      }

      user.isEmailVerified = true;
      await user.save();

      return res
         .status(200)
         .json({ message: 'Email verified successfully', user });
   } catch (error) {
      return res.status(400).json({ message: 'Invalid or expired token' });
   }
};

const loginHandler = async (req: Request, res: Response) => {
   try {
      const result = loginSchema.safeParse(req.body);
      if (!result.success) {
         return res.status(400).json({
            message: 'Invalid input',
            errors: z.treeifyError(result.error),
         });
      }
      const { email, password, twoFactorCode } = result.data;
      const normalizedEmail = email.toLowerCase().trim();
      const user = await User.findOne({ email: normalizedEmail });
      if (!user) {
         return res.status(401).json({ message: 'Invalid email' });
      }

      const isPasswordValid = await comparePassword(password, user.password);
      if (!isPasswordValid) {
         return res.status(401).json({ message: 'Invalid password' });
      }
      // When email verification is mandatory while signup
      // if (!user.isEmailVerified) {
      //    return res.status(403).json({ message: 'Email not verified' });
      // }
      if (user.twoFactorEnabled) {
         if (
            !twoFactorCode ||
            twoFactorCode.length !== 6 ||
            !/^\d{6}$/.test(twoFactorCode) ||
            typeof twoFactorCode !== 'string'
         ) {
            return res
               .status(401)
               .json({ message: 'Two-factor code required' });
         }
         if (!user.twoFactorSecret) {
            return res.status(500).json({
               message: 'Two-factor authentication not properly set up',
            });
         }
         
         const isValidCode = authenticator.check(twoFactorCode, user.twoFactorSecret);
         if (!isValidCode) {
            return res.status(401).json({ message: 'Invalid two-factor code' });
         }
      }

      const accessToken = generateAccessToken(
         user._id.toString(),
         user.role as 'user' | 'admin',
         user.tokenVersion
      );
      const refreshToken = generateRefreshToken(
         user._id.toString(),
         user.tokenVersion
      );

      res.cookie('refreshToken', refreshToken, {
         httpOnly: true,
         secure: process.env.NODE_ENV === 'production',
         sameSite: 'lax',
         maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      return res.status(200).json({
         message: 'Login successful',
         accessToken,
         user: {
            id: user._id,
            email: user.email,
            name: user.name,
            role: user.role,
            isEmailVerified: user.isEmailVerified,
            twoFactorEnabled: user.twoFactorEnabled,
         },
      });
   } catch (error) {
      return res.status(500).json({ message: 'Internal server error' });
   }
};

const refreshHandler = async (req: Request, res: Response) => {
   try {
      const token = req.cookies.refreshToken;
      if (!token) {
         return res.status(401).json({ message: 'Missing refresh token' });
      }
      const payload = verifyRefreshToken(token);
      const user = await User.findById(payload.sub);
      if (!user) {
         return res.status(401).json({ message: 'Invalid refresh token' });
      }

      if (user.tokenVersion !== payload.tokenVersion) {
         return res.status(401).json({ message: 'Invalid refresh token' });
      }
      const newAccessToken = generateAccessToken(
         user._id.toString(),
         user.role as 'user' | 'admin',
         user.tokenVersion
      );
      const newRefreshToken = generateRefreshToken(
         user._id.toString(),
         user.tokenVersion
      );

      res.cookie('refreshToken', newRefreshToken, {
         httpOnly: true,
         secure: process.env.NODE_ENV === 'production',
         sameSite: 'lax',
         maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      return res.status(200).json({
         message: 'Token refreshed successfully',
         accessToken: newAccessToken,
         user: {
            id: user._id,
            email: user.email,
            name: user.name,
            role: user.role,
            isEmailVerified: user.isEmailVerified,
            twoFactorEnabled: user.twoFactorEnabled,
         },
      });
   } catch (error) {}
};

const logOutHandler = async (req: Request, res: Response) => {
   res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
   });
   return res.status(200).json({ message: 'Logged out successfully' });
};

const forgetPasswordHandler = async (req: Request, res: Response) => {
   const { email } = req.body as { email: string };
   if (!email) {
      return res.status(400).json({ message: 'Email is required' });
   }
   const normalizedEmail = email.toLowerCase().trim();
   try {
      const user = await User.findOne({ email: normalizedEmail });
      if (!user) {
         return res.status(404).json({ message: 'User not found' });
      }

      const rawToken = crypto.randomBytes(32).toString('hex');
      const hashedToken = crypto
         .createHash('sha256')
         .update(rawToken)
         .digest('hex');
      user.resetPasswordToken = hashedToken;
      user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
      await user.save();

      const resetUrl = `${process.env.API_URL}/auth/reset-password?token=${rawToken}`;

      const html = await render(
         PasswordResetEmail({
            userEmail: user.email,
            resetLink: resetUrl,
            expirationTime: '15 minutes',
         })
      );

      const { data, error } = await sendEmail(
         user.email,
         'Password Reset Request',
         html
      );
      if (error) {
         console.error('Error sending email:', error);
      }
      return res.status(200).json({
         message: 'A Password reset email sent. Please check your inbox.',
      });
   } catch (error) {
      return res.status(500).json({ message: 'Internal server error' });
   }
};

const resetPasswordHandler = async (req: Request, res: Response) => {
   // const token = req.query.token as string;
   const { newPassword, token } = req.body as {
      newPassword: string;
      token: string;
   };
   if (!token) {
      return res.status(400).json({ message: 'Invalid or missing token' });
   }
   if (!newPassword) {
      return res.status(400).json({ message: 'New password is required' });
   }

   if (newPassword.length < 6) {
      return res
         .status(400)
         .json({ message: 'Password must be at least 6 characters long' });
   }

   try {
      const hashedToken = crypto
         .createHash('sha256')
         .update(token)
         .digest('hex');
      const user = await User.findOne({
         resetPasswordToken: hashedToken,
         resetPasswordExpires: { $gt: new Date() },
      });
      if (!user) {
         return res.status(400).json({ message: 'Invalid or expired token' });
      }
      user.password = await hashPassword(newPassword);
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      user.tokenVersion += 1; // Invalidate existing tokens
      await user.save();
      return res.status(200).json({ message: 'Password reset successfully' });
   } catch (error) {
      return res.status(500).json({ message: 'Internal server error' });
   }
};

//google auth handlers
const getGoogleClient = () => {
   const clientId = process.env.GOOGLE_CLIENT_ID!;
   const clientSecret = process.env.GOOGLE_CLIENT_SECRET!;
   const redirectUri = process.env.GOOGLE_REDIRECT_URI!;
   if (!clientId || !clientSecret || !redirectUri) {
      throw new Error(
         'Google OAuth credentials are not set in environment variables'
      );
   }
   return new OAuth2Client(clientId, clientSecret, redirectUri);
};

const googleAuthStartHandler = (req: Request, res: Response) => {
   try {
      const client = getGoogleClient();
      const url = client.generateAuthUrl({
         access_type: 'offline',
         prompt: 'consent',
         scope: ['profile', 'email', 'openid'],
      });
      return res.redirect(url);
   } catch (error) {
      return res.status(500).json({ message: 'Internal server error' });
   }
};

const googleAuthCallbackHandler = async (req: Request, res: Response) => {
   const code = req.query.code as string;
   if (!code) {
      return res.status(400).json({ message: 'Authorization code is missing' });
   }
   try {
      const client = getGoogleClient();
      const { tokens } = await client.getToken(code);
      if (!tokens.id_token) {
         return res
            .status(400)
            .json({ message: 'ID token not received from Google' });
      }
      client.setCredentials(tokens);
      const ticket = await client.verifyIdToken({
         idToken: tokens.id_token!,
         audience: process.env.GOOGLE_CLIENT_ID!,
      });
      const payload = ticket.getPayload();
      const email = payload?.email;
      const emailVerified = payload?.email_verified;
      if (!email || !emailVerified) {
         return res
            .status(400)
            .json({ message: 'Email not verified by Google' });
      }
      const normalizedEmail = email.toLowerCase().trim();

      let existingUser = await User.findOne({ email: normalizedEmail });
      if (!existingUser) {
         const randomPassword = crypto.randomBytes(16).toString('hex');
         const hashedPassword = await hashPassword(randomPassword);
         // Register new user
         const newUser = {
            email: normalizedEmail,
            name: payload?.name || 'Google User',
            password: hashedPassword, // Random password
            isEmailVerified: true,
         };
         existingUser = await User.create(newUser);
      } else {
         if (!existingUser.isEmailVerified) {
            existingUser.isEmailVerified = true;
            await existingUser.save();
         }
      }
      const accessToken = generateAccessToken(
         existingUser._id.toString(),
         existingUser.role as 'user' | 'admin',
         existingUser.tokenVersion
      );
      const refreshToken = generateRefreshToken(
         existingUser._id.toString(),
         existingUser.tokenVersion
      );
      res.cookie('refreshToken', refreshToken, {
         httpOnly: true,
         secure: process.env.NODE_ENV === 'production',
         sameSite: 'lax',
         maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      return res.status(201).json({
         message: 'User registered via Google OAuth',
         accessToken,
         user: {
            id: existingUser._id,
            email: existingUser.email,
            name: existingUser.name,
            role: existingUser.role,
            isEmailVerified: existingUser.isEmailVerified,
            twoFactorEnabled: existingUser.twoFactorEnabled,
         },
      });
   } catch (error) {
      return res.status(500).json({ message: 'Internal server error' });
   }
};

const twoFASetupHandler = async (req: Request, res: Response) => {
   const authReq = req as any;
   const authUser = authReq.user;

   if (!authUser) {
      return res.status(401).json({ message: 'Not authenticated' });
   }

   try {
      const user = await User.findById(authUser.id);
      if (!user) {
         return res.status(404).json({ message: 'User not found' });
      }

      const secret = authenticator.generateSecret();
      const issuer = 'MyApp';
      const otpauth = authenticator.keyuri(user.email, issuer, secret);
      user.twoFactorSecret = secret;
      user.twoFactorEnabled = false; // Initially disabled, enable after verification
      await user.save();
      return res.status(200).json({ message: '2FA setup successful', otpauth });
   } catch (error) {
      return res.status(500).json({ message: 'Internal server error' });
   }
};

const twoFactorVerifyHandler = async (req: Request, res: Response) => {
   const authReq = req as any;
   const authUser = authReq.user;
   if (!authUser) {
      return res.status(401).json({ message: 'Not authenticated' });
   }
   const { twoFactorCode } = req.body as { twoFactorCode?: string };
   if (
      !twoFactorCode ||
      twoFactorCode.length !== 6 ||
      !/^\d{6}$/.test(twoFactorCode) ||
      typeof twoFactorCode !== 'string'
   ) {
      return res.status(400).json({ message: 'Invalid two-factor code' });
   }
   try {
      const user = await User.findById(authUser.id);
      if (!user) {
         return res.status(404).json({ message: 'User not found' });
      }
      if (!user.twoFactorSecret) {
         return res
            .status(400)
            .json({ message: '2FA not set up for this user' });
      }
      const isValid = authenticator.check(twoFactorCode, user.twoFactorSecret);

      if (!isValid) {
         return res.status(400).json({ message: 'Invalid two-factor code' });
      }
      user.twoFactorEnabled = true;
      await user.save();
      return res
         .status(200)
         .json({ message: 'Two-factor authentication verified successfully' });
   } catch (error) {
      return res.status(500).json({ message: 'Internal server error' });
   }
};

export {
   registerHandler,
   verifyEmailHandler,
   loginHandler,
   refreshHandler,
   logOutHandler,
   forgetPasswordHandler,
   resetPasswordHandler,
   googleAuthStartHandler,
   googleAuthCallbackHandler,
   twoFASetupHandler,
   twoFactorVerifyHandler,
};
