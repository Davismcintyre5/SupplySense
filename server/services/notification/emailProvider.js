import SystemSettings from '../../models/admin/SystemSettingsModel.js';

let cachedProvider = null;
let cachedAt = 0;

const getProvider = async () => {
  const now = Date.now();
  if (cachedProvider && (now - cachedAt) < 60000) {
    return cachedProvider;
  }

  try {
    const settings = await SystemSettings.getSettings();
    const emailConfig = settings?.emailConfig || {};
    const provider = emailConfig.provider || process.env.EMAIL_PROVIDER || 'brevo';
    
    cachedProvider = {
      provider,
      brevo: {
        apiKey: emailConfig.brevoApiKey || process.env.BREVO_API_KEY,
        senderEmail: emailConfig.brevoSenderEmail || process.env.BREVO_SENDER_EMAIL,
        senderName: emailConfig.brevoSenderName || process.env.BREVO_SENDER_NAME
      },
      hdmBridge: {
        apiKey: emailConfig.hdmApiKey || process.env.HDM_API_KEY,
        apiUrl: emailConfig.hdmApiUrl || process.env.HDM_API_URL,
        fromEmail: emailConfig.hdmFromEmail || process.env.HDM_FROM_EMAIL,
        fromName: emailConfig.hdmFromName || process.env.HDM_FROM_NAME
      }
    };
    cachedAt = now;
    return cachedProvider;
  } catch (error) {
    return {
      provider: process.env.EMAIL_PROVIDER || 'brevo',
      brevo: {
        apiKey: process.env.BREVO_API_KEY,
        senderEmail: process.env.BREVO_SENDER_EMAIL,
        senderName: process.env.BREVO_SENDER_NAME
      },
      hdmBridge: {
        apiKey: process.env.HDM_API_KEY,
        apiUrl: process.env.HDM_API_URL,
        fromEmail: process.env.HDM_FROM_EMAIL,
        fromName: process.env.HDM_FROM_NAME
      }
    };
  }
};

const sendEmail = async ({ to, subject, htmlBody, textBody = '' }) => {
  const config = await getProvider();

  if (config.provider === 'hdm_bridge') {
    const { sendViaHDMBridge } = await import('../../config/hdmBridge.js');
    return sendViaHDMBridge({ to, subject, htmlBody, textBody });
  }

  const { sendViaBrevo } = await import('../../config/brevo.js');
  return sendViaBrevo({ to, subject, htmlBody, textBody });
};

const getSenderInfo = async () => {
  const config = await getProvider();
  if (config.provider === 'hdm_bridge') {
    return { email: config.hdmBridge.fromEmail, name: config.hdmBridge.fromName };
  }
  return { email: config.brevo.senderEmail, name: config.brevo.senderName };
};

export { sendEmail, getSenderInfo, getProvider };