import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY!);

const sendEmail = async (to: string, subject: string, html: string) => {
   try {
      const { data, error } = await resend.emails.send({
         from: 'MyApp <onboarding@resend.dev>',
         to: [to],
         subject: subject,
         html: html,
      });
      return { data, error };
   } catch (error) {
      console.error('Error sending email:', error);
      return { data: null, error };
   }
};

export { sendEmail };
