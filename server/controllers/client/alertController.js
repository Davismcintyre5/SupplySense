import Alert from '../../models/client/AlertModel.js';
import Product from '../../models/client/ProductModel.js';
import Transaction from '../../models/client/TransactionModel.js';
import Customer from '../../models/client/CustomerModel.js';
import ClientOrg from '../../models/admin/ClientOrgModel.js';
import { sendEmail } from '../../services/notification/emailProvider.js';

const getAlerts = async (req, res) => {
  try {
    const tenantId = req.user.organizationId;
    const { page = 1, limit = 50, severity, alertType, isRead } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    await generateAutoAlerts(tenantId);

    const query = { organizationId: tenantId, isDismissed: false };
    if (severity) query.severity = severity;
    if (alertType) query.alertType = alertType;
    if (isRead !== undefined) query.isRead = isRead === 'true';

    const [alerts, total] = await Promise.all([
      Alert.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Alert.countDocuments(query)
    ]);

    res.json({ alerts, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } });
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const generateAutoAlerts = async (tenantId) => {
  try {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    const org = await ClientOrg.findById(tenantId).select('email organizationName');

    // LOW STOCK ALERTS
    const lowStockProducts = await Product.find({
      organizationId: tenantId,
      isActive: true,
      $expr: { $lte: ['$stockLevel', '$reorderThreshold'] }
    });

    for (const product of lowStockProducts) {
      const existing = await Alert.findOne({
        organizationId: tenantId,
        alertType: 'low_stock',
        referenceId: product._id,
        isDismissed: false,
        createdAt: { $gte: fiveMinAgo }
      });

      if (!existing) {
        const severity = product.stockLevel === 0 ? 'critical' : 'warning';
        const alertData = {
          alertType: 'low_stock',
          severity,
          title: 'Low Stock Alert',
          message: `${product.name} is below reorder threshold (${product.stockLevel} remaining, threshold: ${product.reorderThreshold}).`,
          referenceId: product._id,
          referenceModel: 'Product'
        };

        await createAlertWithNotification(tenantId, alertData, org?.email, org?.organizationName);
      }
    }

    // TRANSACTION ANOMALIES
    const transactions = await Transaction.find({
      organizationId: tenantId,
      status: 'completed',
      createdAt: { $gte: fiveMinAgo }
    }).lean();

    if (transactions.length > 0) {
      const amounts = transactions.map(t => t.amount);
      const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
      const anomalies = transactions.filter(t => t.amount > avg * 3 && t.amount > 1000);

      for (const tx of anomalies) {
        const existing = await Alert.findOne({
          organizationId: tenantId,
          alertType: 'transaction_anomaly',
          referenceId: tx._id,
          isDismissed: false
        });

        if (!existing) {
          const alertData = {
            alertType: 'transaction_anomaly',
            severity: 'warning',
            title: 'Unusual Transaction Detected',
            message: `Transaction of ${tx.amount} is significantly above average (${Math.round(avg)}). Please review.`,
            referenceId: tx._id,
            referenceModel: 'Transaction'
          };

          await createAlertWithNotification(tenantId, alertData, org?.email, org?.organizationName);
        }
      }
    }

    // CUSTOMER CHURN RISK
    const atRiskCustomers = await Customer.find({
      organizationId: tenantId,
      isActive: true,
      churnRisk: { $gte: 60 }
    });

    for (const customer of atRiskCustomers) {
      const existing = await Alert.findOne({
        organizationId: tenantId,
        alertType: 'customer_churn_risk',
        referenceId: customer._id,
        isDismissed: false,
        createdAt: { $gte: fiveMinAgo }
      });

      if (!existing) {
        const severity = customer.churnRisk >= 80 ? 'critical' : 'warning';
        const alertData = {
          alertType: 'customer_churn_risk',
          severity,
          title: 'Customer Churn Risk',
          message: `${customer.fullName} has a churn risk of ${customer.churnRisk}%. Consider retention actions.`,
          referenceId: customer._id,
          referenceModel: 'Customer'
        };

        await createAlertWithNotification(tenantId, alertData, org?.email, org?.organizationName);
      }
    }
  } catch (e) {
    console.warn('Auto-alert generation failed:', e.message);
  }
};

const createAlertWithNotification = async (organizationId, alertData, userEmail, userName) => {
  const alert = await Alert.create({ organizationId, ...alertData });

  if (userEmail) {
    const severityColors = { info: '#2563eb', warning: '#f59e0b', critical: '#ef4444' };
    const color = severityColors[alertData.severity] || '#2563eb';

    const html = `
      <div style="font-family:'Segoe UI',system-ui,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.06);">
        <div style="background:${color};padding:20px 32px;text-align:center;">
          <h2 style="color:#fff;font-size:1.2rem;margin:0;">${alertData.severity?.toUpperCase()} Alert</h2>
        </div>
        <div style="padding:32px;">
          <h3 style="color:#1e293b;">${alertData.title}</h3>
          <p style="color:#475569;">${alertData.message}</p>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:16px 0;">
            <p style="margin:4px 0;"><strong>Type:</strong> ${alertData.alertType}</p>
            <p style="margin:4px 0;"><strong>Severity:</strong> ${alertData.severity}</p>
            <p style="margin:4px 0;"><strong>Date:</strong> ${new Date().toLocaleString()}</p>
          </div>
          <p style="color:#475569;">Log in to your dashboard to take action.</p>
        </div>
      </div>
    `;

    sendEmail({
      to: userEmail,
      subject: `[${alertData.severity?.toUpperCase()}] ${alertData.title}`,
      htmlBody: html
    }).catch((err) => {
      console.warn('Failed to send alert email:', err.message);
    });
  }

  return alert;
};

const markAsRead = async (req, res) => {
  try {
    const alert = await Alert.findOne({ _id: req.params.id, organizationId: req.user.organizationId });
    if (!alert) return res.status(404).json({ message: 'Alert not found.' });
    await alert.markAsRead(req.user._id);
    res.json(alert);
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const markAllRead = async (req, res) => {
  try {
    await Alert.updateMany(
      { organizationId: req.user.organizationId, isRead: false },
      { isRead: true, readAt: new Date(), readBy: req.user._id }
    );
    res.json({ message: 'All alerts marked as read.' });
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const actionAlert = async (req, res) => {
  try {
    const { actionTaken } = req.body;
    const alert = await Alert.findOne({ _id: req.params.id, organizationId: req.user.organizationId });
    if (!alert) return res.status(404).json({ message: 'Alert not found.' });
    await alert.markAsActioned(actionTaken || 'Action taken');
    res.json(alert);
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const dismissAlert = async (req, res) => {
  try {
    const alert = await Alert.findOne({ _id: req.params.id, organizationId: req.user.organizationId });
    if (!alert) return res.status(404).json({ message: 'Alert not found.' });
    await alert.dismiss();
    res.json({ message: 'Alert dismissed.' });
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const getUnreadCount = async (req, res) => {
  try {
    const count = await Alert.countDocuments({
      organizationId: req.user.organizationId,
      isRead: false,
      isDismissed: false
    });
    res.json({ unreadCount: count });
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

export {
  getAlerts,
  markAsRead,
  markAllRead,
  actionAlert,
  dismissAlert,
  getUnreadCount,
  createAlertWithNotification
};