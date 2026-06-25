import SystemSettings from '../../models/admin/SystemSettingsModel.js';
import { sendEmail } from '../../services/notification/emailProvider.js';

const getSystemSettings = async (req, res) => {
  try {
    const settings = await SystemSettings.getSettings();
    res.json(settings);
  } catch (error) {
    console.error('Get system settings error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const updateSystemSettings = async (req, res) => {
  try {
    const settings = await SystemSettings.getSettings();
    const { systemName, licenseKeyPrefix, trialDuration, clientAppUrl, adminAppUrl, brevoSender, general, aiConfig, emailConfig, maintenance } = req.body;

    if (systemName !== undefined) settings.systemName = systemName;
    if (licenseKeyPrefix !== undefined) settings.licenseKeyPrefix = licenseKeyPrefix;
    if (trialDuration !== undefined) settings.trialDuration = trialDuration;
    if (clientAppUrl !== undefined) settings.clientAppUrl = clientAppUrl;
    if (adminAppUrl !== undefined) settings.adminAppUrl = adminAppUrl;
    if (brevoSender !== undefined) settings.brevoSender = brevoSender;

    if (general) {
      settings.general = { ...settings.general.toObject(), ...general };
    }

    if (aiConfig) {
      settings.aiConfig = { ...settings.aiConfig.toObject?.() || settings.aiConfig, ...aiConfig };
      settings.markModified('aiConfig');
    }

    if (emailConfig) {
      settings.emailConfig = { ...settings.emailConfig.toObject?.() || settings.emailConfig, ...emailConfig };
      settings.markModified('emailConfig');
    }

    if (maintenance) {
      settings.maintenance = { ...settings.maintenance.toObject?.() || settings.maintenance, ...maintenance };
      settings.markModified('maintenance');
    }

    await settings.save();
    res.json(settings);
  } catch (error) {
    console.error('Update system settings error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const testEmailConfig = async (req, res) => {
  try {
    const html = `
      <h2>✅ Test Email</h2>
      <p>This is a test email from SupplySense.</p>
      <p>If you received this, your email configuration is working correctly.</p>
      <p>Sent at: ${new Date().toLocaleString()}</p>
    `;
    await sendEmail({ to: req.admin.email, subject: 'SupplySense — Test Email', htmlBody: html });
    res.json({ message: 'Test email sent to ' + req.admin.email });
  } catch (error) {
    console.error('Test email error:', error);
    res.status(500).json({ message: 'Failed to send test email. Check your email provider configuration.' });
  }
};

export { getSystemSettings, updateSystemSettings, testEmailConfig };