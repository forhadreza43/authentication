import * as React from 'react';
import {
   Body,
   Button,
   Container,
   Head,
   Heading,
   Html,
   Link,
   Preview,
   Section,
   Text,
   Tailwind,
} from '@react-email/components';

interface PasswordResetEmailProps {
   userEmail: string;
   resetLink: string;
   expirationTime: string;
}

const PasswordResetEmail = ({ userEmail, resetLink, expirationTime }: PasswordResetEmailProps) => {


   return (
      <Html lang="en" dir="ltr">
         <Head />
         <Preview>Reset your password - Action required</Preview>
         <Tailwind>
            <Body className="bg-gray-100 p-[40px] font-sans">
               <Container className="mx-auto bg-white rounded-[8px] px-[48px] py-[40px] max-w-[600px]">
                  {/* Header */}
                  <Section className="text-center mb-[32px]">
                     <Heading className="text-[28px] font-bold text-gray-900 m-0 mb-[8px]">
                        Reset Your Password
                     </Heading>
                     <Text className="text-[16px] text-gray-600 m-0">
                        We received a request to reset your password
                     </Text>
                  </Section>

                  {/* Main Content */}
                  <Section className="mb-[32px]">
                     <Text className="text-[16px] text-gray-700 mb-[16px] m-0">
                        Hello,
                     </Text>
                     <Text className="text-[16px] text-gray-700 mb-[16px] m-0">
                        We received a request to reset the password for your
                        account associated with <strong>{userEmail}</strong>.
                     </Text>
                     <Text className="text-[16px] text-gray-700 mb-[24px] m-0">
                        Click the button below to create a new password. This
                        link will expire in {expirationTime} for your security.
                     </Text>
                  </Section>

                  {/* CTA Button */}
                  <Section className="text-center mb-[32px]">
                     <Button
                        href={resetLink}
                        className="bg-blue-600 text-white px-[32px] py-[16px] rounded-[8px] text-[16px] font-semibold no-underline box-border"
                     >
                        Reset Password
                     </Button>
                  </Section>

                  {/* Alternative Link */}
                  <Section className="mb-[32px]">
                     <Text className="text-[14px] text-gray-600 mb-[8px] m-0">
                        If the button above doesn't work, copy and paste this
                        link into your browser:
                     </Text>
                     <Link
                        href={resetLink}
                        className="text-blue-600 text-[14px] break-all"
                     >
                        {resetLink}
                     </Link>
                  </Section>

                  {/* Security Notice */}
                  <Section className="bg-yellow-50 border-l-4 border-yellow-400 p-[16px] mb-[32px]">
                     <Text className="text-[14px] text-yellow-800 m-0 mb-[8px] font-semibold">
                        Security Notice:
                     </Text>
                     <Text className="text-[14px] text-yellow-700 m-0">
                        If you didn't request this password reset, please ignore
                        this email. Your password will remain unchanged. For
                        additional security, consider enabling two-factor
                        authentication on your account.
                     </Text>
                  </Section>

                  {/* Footer */}
                  <Section className="border-t border-gray-200 pt-[24px]">
                     <Text className="text-[12px] text-gray-500 text-center mb-[8px] m-0">
                        This email was sent to {userEmail}
                     </Text>
                     <Text className="text-[12px] text-gray-500 text-center mb-[8px] m-0">
                        © 2025 Your Company Name. All rights reserved.
                     </Text>
                     <Text className="text-[12px] text-gray-500 text-center m-0">
                        123 Business Street, Suite 100, City, State 12345 |{' '}
                        <Link href="#" className="text-gray-500 underline">
                           Unsubscribe
                        </Link>
                     </Text>
                  </Section>
               </Container>
            </Body>
         </Tailwind>
      </Html>
   );
};

PasswordResetEmail.PreviewProps = {
   userEmail: 'forhad.bimt@gmail.com',
   resetLink: 'https://yourapp.com/reset-password?token=abc123xyz789',
   expirationTime: '24 hours',
};

export default PasswordResetEmail;
