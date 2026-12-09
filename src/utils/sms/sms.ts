/** SMS / WhatsApp OTP sender. Replace the body with your provider (Twilio, MSG91, ...). */
export const sendOtpSms = async (phone: string, code: string, channel: "sms" | "whatsapp" = "sms") => {
  if (!process.env.SMS_API_KEY) {
    console.log(`[${channel}:dev] OTP for ${phone}: ${code}`);
    return;
  }
  // TODO: integrate provider here
};
