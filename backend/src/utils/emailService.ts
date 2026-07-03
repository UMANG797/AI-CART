import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Sends an email via Nodemailer.
 */
export const sendEmail = async (to: string, subject: string, text: string) => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.error('SMTP configuration is missing from .env. Skipping email send.');
    return null;
  }

  try {
    const info = await transporter.sendMail({
      from: `"AI-CART Authentication" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
    });
    console.log(`Email successfully sent to ${to}. Message ID: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error('Failed to send Email via Nodemailer:', error);
    throw error;
  }
};
