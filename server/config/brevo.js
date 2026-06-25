import SibApiV3Sdk from 'sib-api-v3-sdk';
import env from './env.js';

const defaultClient = SibApiV3Sdk.ApiClient.instance;
const apiKey = defaultClient.authentications['api-key'];
apiKey.apiKey = env.BREVO_API_KEY;

const emailApi = new SibApiV3Sdk.TransactionalEmailsApi();
const smsApi = new SibApiV3Sdk.TransactionalSMSApi();

const brevoConfig = {
  sender: { email: env.BREVO_SENDER_EMAIL, name: env.BREVO_SENDER_NAME }
};

const sendViaBrevo = async ({ to, subject, htmlBody, textBody = '' }) => {
  try {
    const sendSmtpEmail = {
      sender: brevoConfig.sender,
      to: [{ email: to }],
      subject,
      htmlContent: htmlBody,
      textContent: textBody
    };
    const response = await emailApi.sendTransacEmail(sendSmtpEmail);
    return { success: true, messageId: response.messageId };
  } catch (error) {
    console.error('Brevo send failed:', error.message);
    return { success: false, error: error.message };
  }
};

export { emailApi, smsApi, brevoConfig, sendViaBrevo };