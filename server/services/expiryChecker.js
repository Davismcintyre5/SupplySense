import ClientOrg from '../models/admin/ClientOrgModel.js';
import { createAlertWithNotification } from '../controllers/client/alertController.js';
import AuditLog from '../models/admin/AuditLogModel.js';

const checkLicenseExpiry = async () => {
  try {
    const now = new Date();
    const warningDate = new Date();
    warningDate.setDate(warningDate.getDate() + 7);

    // Find orgs expiring within 7 days
    const expiringSoon = await ClientOrg.find({
      planEndDate: { $lte: warningDate, $gt: now },
      plan: { $ne: 'inactive' }
    });

    for (const org of expiringSoon) {
      const daysLeft = Math.ceil((org.planEndDate - now) / (1000 * 60 * 60 * 24));

      await createAlertWithNotification(
        org._id,
        {
          alertType: 'license_expiring',
          severity: daysLeft <= 3 ? 'critical' : 'warning',
          title: 'License Expiring Soon',
          message: `Your ${org.plan} plan expires in ${daysLeft} day(s). Renew to avoid service interruption.`,
          referenceId: org._id,
          referenceModel: 'ClientOrg'
        },
        org.email,
        org.organizationName
      );
    }

    // Find already expired
    const expiredOrgs = await ClientOrg.find({
      planEndDate: { $lte: now },
      plan: { $ne: 'inactive' }
    });

    for (const org of expiredOrgs) {
      console.log(`[ExpiryChecker] License expired: ${org.organizationName}`);

      org.plan = 'inactive';
      await org.save();

      await createAlertWithNotification(
        org._id,
        {
          alertType: 'license_expired',
          severity: 'critical',
          title: 'License Expired',
          message: `Your plan has expired. Please renew to restore access.`,
          referenceId: org._id,
          referenceModel: 'ClientOrg'
        },
        org.email,
        org.organizationName
      );

      await AuditLog.create({
        organizationId: org._id,
        action: 'License expired',
        actionType: 'system_event',
        description: `License expired for ${org.organizationName}`,
        severity: 'warning'
      });
    }

    if (expiringSoon.length === 0 && expiredOrgs.length === 0) {
      console.log('[ExpiryChecker] All licenses up to date');
    } else {
      console.log(`[ExpiryChecker] ${expiringSoon.length} expiring soon, ${expiredOrgs.length} expired`);
    }
  } catch (error) {
    console.error('[ExpiryChecker] Error:', error.message);
  }
};

const getMillisecondsUntil8AM = () => {
  const now = new Date();
  const target = new Date(now);
  target.setHours(8, 0, 0, 0);

  if (now > target) {
    target.setDate(target.getDate() + 1);
  }

  return target.getTime() - now.getTime();
};

const startExpiryChecker = () => {
  const msUntil8AM = getMillisecondsUntil8AM();

  console.log(`[ExpiryChecker] Daily license check at 8:00 AM (first run in ${(msUntil8AM / 1000 / 60 / 60).toFixed(1)}h)`);

  // Run on startup
  checkLicenseExpiry();

  // Schedule daily at 8am
  setTimeout(() => {
    checkLicenseExpiry();
    setInterval(checkLicenseExpiry, 24 * 60 * 60 * 1000);
  }, msUntil8AM);
};

export { startExpiryChecker };