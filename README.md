# Authentication API

A robust and secure authentication system built with Node.js, Express, TypeScript, and MongoDB. This project provides a complete authentication solution with email verification, password reset, Google OAuth, and role-based access control.

## Features

- **User Registration & Login** - Secure user registration with email verification
- **Email Verification** - Automated email verification system using React Email templates
- **Password Management** - Forgot password and reset password functionality
- **JWT Authentication** - Access and refresh token implementation
- **Google OAuth 2.0** - Sign in with Google integration
- **Role-Based Access Control (RBAC)** - Admin and user roles with middleware protection
- **Two-Factor Authentication (2FA)** - Enhanced security with OTP support
- **Security** - Password hashing with bcryptjs, cookie-based authentication
- **TypeScript** - Full type safety throughout the application
- **Input Validation** - Schema validation using Zod

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js 5
- **Language:** TypeScript
- **Database:** MongoDB with Mongoose ODM
- **Authentication:** JWT (jsonwebtoken)
- **Password Hashing:** bcryptjs
- **Email Service:** Resend
- **Email Templates:** React Email
- **OAuth:** Google Auth Library
- **2FA:** otplib, qrcode
- **Validation:** Zod
- **Dev Tools:** tsx, nodemon

## Prerequisites

- Node.js (v22 or higher)
- MongoDB (local or cloud instance)
- npm or yarn
- Google OAuth credentials (for Google Sign-In)
- Email service API key (Resend)

## Installation

1. Clone the repository:
```bash
git clone https://github.com/forhadreza43/authentication.git
cd authentication
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory:
```env
# Server
PORT=5000
NODE_ENV=development
API_URL=http://localhost:5000

# Database
MONGODB_URI=mongodb://localhost:27017/authentication

# JWT Secrets
JWT_ACCESS_SECRET=your_access_token_secret_here
JWT_REFRESH_SECRET=your_refresh_token_secret_here

# Email Service (Resend)
RESEND_API_KEY=your_resend_api_key_here
EMAIL_FROM=noreply@yourdomain.com

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:5000/auth/google/callback

# Frontend URL
CLIENT_URL=http://localhost:3000
```

4. Build the project:
```bash
npm run build
```

## Usage

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```
### Packages
```bash
npm i express cors mongoose dotenv zod bcryptjs cookie-parser jsonwebtoken @react-email/render resend nodemon crypto google-auth-library otplib qrcode
```
```bash
npm i -D typescript ts-node-dev @types/node @types/express @types/bcryptjs @types/cookie-parser @types/jsonwebtoken @types/cors @types/react @types/qrcode
```

## API Endpoints

### Authentication Routes (`/auth`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/register` | Register a new user | No |
| POST | `/auth/login` | Login user | No |
| POST | `/auth/refresh` | Refresh access token | No |
| GET | `/auth/verify-email` | Verify email address | No |
| POST | `/auth/logout` | Logout user | No |
| POST | `/auth/forget-password` | Request password reset | No |
| POST | `/auth/reset-password` | Reset password | No |
| GET | `/auth/google` | Initiate Google OAuth | No |
| GET | `/auth/google/callback` | Google OAuth callback | No |
| POST | `/auth/2fa/setup` | Two Factor Setup | Yes |
| POST | `/auth/2fa/verify` | Two Factor verify | Yes |

### User Routes (`/user`)

Protected routes requiring authentication.

### Admin Routes (`/admin`)

Protected routes requiring admin role.

## Request/Response Examples

### Register User
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "name": "John Doe"
}
```

**Response:**
```json
{
  "message": "Registration successful. Please check your email to verify your account."
}
```

### Login User
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "user"
  },
  "accessToken": "jwt_access_token"
}
```

### Refresh Token
```http
POST /auth/refresh
Cookie: refreshToken=jwt_refresh_token
```

## Project Structure

```
authentication/
├── .env                        # Environment variables
├── .gitignore                  # Git ignore file
├── server.ts                   # Entry point
├── package.json                # Dependencies and scripts
├── tsconfig.json               # TypeScript configuration
├── README.md                   # Project documentation
├── scripts/                    # Utility scripts
│   ├── qrcode/                 # QR code related scripts
│   └── totp-qr.ts             # TOTP QR code generator
└── src/
    ├── app.ts                  # Express app configuration
    ├── config/
    │   └── db.ts              # Database connection
    ├── controllers/
    │   └── auth/
    │       └── auth.controller.ts  # Authentication logic
    ├── middleware/
    │   ├── requireAuth.ts     # Authentication middleware
    │   └── requireRole.ts     # Role-based authorization
    ├── models/
    │   └── user.model.ts      # User schema
    ├── routes/
    │   ├── admin.route.ts     # Admin routes
    │   ├── auth.route.ts      # Auth routes
    │   └── user.route.ts      # User routes
    ├── schema/
    │   └── auth.schema.ts     # Zod validation schemas
    └── utils/
        ├── email.ts           # Email sending utility
        ├── EmailVerification.tsx  # Email verification template
        ├── hash.ts            # Password hashing
        ├── PasswordResetEmail.tsx # Password reset template
        └── token.ts           # JWT token utilities
```

## Security Features

- **Password Hashing**: All passwords are hashed using bcryptjs before storage
- **JWT Tokens**: Secure access and refresh token implementation
- **HTTP-Only Cookies**: Refresh tokens stored in HTTP-only cookies
- **Email Verification**: Users must verify their email before accessing protected resources
- **Password Reset**: Secure password reset flow with time-limited tokens
- **Token Versioning**: Ability to invalidate all user sessions
- **Role-Based Access**: Middleware to protect routes based on user roles
- **Input Validation**: All inputs validated using Zod schemas

## Middleware

### `requireAuth`
Verifies JWT access token and attaches user to request object.

```typescript
router.get('/profile', requireAuth, profileHandler);
```

### `requireRole`
Checks if authenticated user has required role.

```typescript
router.delete('/user/:id', requireAuth, requireRole(['admin']), deleteUserHandler);
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| PORT | Server port number | No (default: 5000) |
| NODE_ENV | Environment (development/production) | Yes |
| API_URL | Backend API URL | Yes |
| MONGODB_URI | MongoDB connection string | Yes |
| JWT_ACCESS_SECRET | Secret for access tokens | Yes |
| JWT_REFRESH_SECRET | Secret for refresh tokens | Yes |
| RESEND_API_KEY | Resend API key for emails | Yes |
| EMAIL_FROM | Sender email address | Yes |
| GOOGLE_CLIENT_ID | Google OAuth client ID | Yes (if using OAuth) |
| GOOGLE_CLIENT_SECRET | Google OAuth client secret | Yes (if using OAuth) |
| GOOGLE_REDIRECT_URI | Google OAuth redirect URI | Yes (if using OAuth) |
| CLIENT_URL | Frontend application URL | Yes |

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the ISC License.

## Author

**forhadreza43**

## Acknowledgments

- Express.js team for the excellent web framework
- MongoDB team for the database
- All contributors who helped with this project

## Support

For support, email forhadreza43@github.com or open an issue in the repository.
