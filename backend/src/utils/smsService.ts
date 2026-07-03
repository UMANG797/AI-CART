import twilio from 'twilio';

// Initialize the Twilio client using environment variables
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

const client = twilio(accountSid, authToken);

/**
 * Sends an SMS message via Twilio.
 * 
 * @param to - The recipient's mobile number (e.g., '+1234567890')
 * @param body - The text message content to send
 * @returns A promise resolving to the Twilio message object, or null if missing config
 */
export const sendSms = async (to: string, body: string) => {
  if (!accountSid || !authToken || !twilioPhoneNumber) {
    console.error('Twilio SMS configuration is missing from .env. Skipping SMS send.');
    return null;
  }

  try {
    const message = await client.messages.create({
      body,
      from: twilioPhoneNumber,
      to,
    });
    console.log(`SMS successfully sent to ${to}. Message SID: ${message.sid}`);
    return message;
  } catch (error) {
    console.error('Failed to send SMS via Twilio:', error);
    throw error;
  }
};
