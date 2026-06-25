import axios from 'axios';
import env from './env.js';

const hdmBridgeClient = axios.create({
  baseURL: env.HDM_API_URL,
  timeout: 30000,
  headers: {
    'Authorization': `Bearer ${env.HDM_API_KEY}`,
    'Content-Type': 'application/json'
  }
});

const hdmBridgeConfig = {
  fromEmail: env.HDM_FROM_EMAIL,
  fromName: env.HDM_FROM_NAME
};

const sendViaHDMBridge = async ({ to, subject, htmlBody, textBody = '' }) => {
  try {
    const response = await hdmBridgeClient.post('/emails/send', {
      from: hdmBridgeConfig.fromEmail,
      fromName: hdmBridgeConfig.fromName,
      to,
      subject,
      htmlBody,
      textBody: textBody || subject
    });
    return { success: true, messageId: response.data?.messageId || 'sent' };
  } catch (error) {
    console.error('HDM Bridge send failed:', error.message);
    return { success: false, error: error.message };
  }
};

export { hdmBridgeConfig, sendViaHDMBridge };