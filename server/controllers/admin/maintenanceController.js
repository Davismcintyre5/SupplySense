import SystemSettings from '../../models/admin/SystemSettingsModel.js';
import AuditLog from '../../models/admin/AuditLogModel.js';
import { sendEmail } from '../../services/notification/emailProvider.js';
import { maintenanceNotice, maintenanceStarted, maintenanceCompleted } from '../../services/notification/emailTemplates.js';
import ClientOrg from '../../models/admin/ClientOrgModel.js';

const getMaintenanceStatus = async (req, res) => {
  try {
    const settings = await SystemSettings.getSettings();
    res.json(settings?.maintenance || { enabled: false, message: '', startTime: null, endTime: null });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const updateMaintenance = async (req, res) => {
  try {
    const { enabled, message, startTime, endTime } = req.body;
    const settings = await SystemSettings.getSettings();

    const previousEnabled = settings.maintenance?.enabled;
    settings.maintenance = {
      enabled: enabled !== undefined ? enabled : settings.maintenance?.enabled || false,
      message: message !== undefined ? message : settings.maintenance?.message || '',
      startTime: startTime !== undefined ? startTime : settings.maintenance?.startTime || null,
      endTime: endTime !== undefined ? endTime : settings.maintenance?.endTime || null
    };
    settings.markModified('maintenance');
    await settings.save();

    if (enabled === true && !previousEnabled) {
      const orgs = await ClientOrg.find({ isActive: true }).select('email organizationName').lean();
      for (const org of orgs) {
        if (org.email) {
          try {
            const html = maintenanceStarted({
              message: message || 'The platform is undergoing scheduled maintenance.',
              endTime: endTime || new Date(Date.now() + 3600000)
            });
            await sendEmail({ to: org.email, subject: 'SupplySense Maintenance Started', htmlBody: html });
          } catch (e) { console.warn(`Failed to email ${org.email}:`, e.message); }
        }
      }

      await AuditLog.create({
        action: 'Maintenance mode enabled',
        actionType: 'system_event',
        performedBy: req.admin._id,
        performedByModel: 'AdminUser',
        description: `Maintenance started: ${message || 'No message'}`,
        severity: 'warning'
      });
    }

    if (enabled === false && previousEnabled) {
      const orgs = await ClientOrg.find({ isActive: true }).select('email organizationName').lean();
      for (const org of orgs) {
        if (org.email) {
          try {
            const html = maintenanceCompleted({
              message: 'The platform is now fully operational. Thank you for your patience.'
            });
            await sendEmail({ to: org.email, subject: 'SupplySense Maintenance Complete', htmlBody: html });
          } catch (e) { console.warn(`Failed to email ${org.email}:`, e.message); }
        }
      }

      await AuditLog.create({
        action: 'Maintenance mode disabled',
        actionType: 'system_event',
        performedBy: req.admin._id,
        performedByModel: 'AdminUser',
        description: 'Maintenance completed',
        severity: 'info'
      });
    }

    res.json(settings.maintenance);
  } catch (error) {
    console.error('Update maintenance error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const sendMaintenanceAnnouncement = async (req, res) => {
  try {
    const { message, startTime, endTime } = req.body;
    if (!message) return res.status(400).json({ message: 'Message is required.' });

    const orgs = await ClientOrg.find({ isActive: true }).select('email organizationName').lean();
    let sent = 0;
    let failed = 0;

    for (const org of orgs) {
      if (org.email) {
        try {
          const html = maintenanceNotice({
            message,
            startTime: startTime || new Date(),
            endTime: endTime || new Date(Date.now() + 3600000)
          });
          await sendEmail({ to: org.email, subject: 'SupplySense Scheduled Maintenance', htmlBody: html });
          sent++;
        } catch (e) { failed++; }
      }
    }

    await AuditLog.create({
      action: 'Maintenance announcement sent',
      actionType: 'system_event',
      performedBy: req.admin._id,
      performedByModel: 'AdminUser',
      description: `Announcement sent to ${sent} orgs (${failed} failed): ${message}`,
      severity: 'info'
    });

    res.json({ message: `Announcement sent to ${sent} organizations.`, sent, failed });
  } catch (error) {
    console.error('Send announcement error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

export { getMaintenanceStatus, updateMaintenance, sendMaintenanceAnnouncement };