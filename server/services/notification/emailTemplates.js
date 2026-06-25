import emailLayout from './emailLayout.js';

const welcomeEmail = ({ fullName, licenseKey, plan, billingCycle, trialDays }) => {
  const content = `
    <h2 style="margin-bottom:8px;">🎉 Welcome to SupplySense!</h2>
    <p style="color:#64748b;margin-bottom:20px;">Hi ${fullName},</p>
    <p>Your account has been created successfully. ${trialDays ? `Start your <span class="highlight">${trialDays}-day free trial</span> and transform your supply chain today.` : 'Your subscription is now active.'}</p>
    
    <div class="card">
      <p style="font-weight:600;margin-bottom:10px;">Your License Key:</p>
      <p style="font-family:monospace;font-size:1.1rem;background:#fff;padding:10px;border-radius:6px;text-align:center;letter-spacing:1px;">${licenseKey}</p>
      <p style="margin-top:8px;"><strong>Plan:</strong> ${plan} &middot; <strong>Billing:</strong> ${billingCycle}</p>
      ${trialDays ? `<p><strong>Trial Ends:</strong> ${new Date(Date.now() + trialDays * 86400000).toLocaleDateString()}</p>` : ''}
    </div>

    <div class="warning"><strong>⚠️ Keep this key safe!</strong> You will need it to activate your device when logging in. It cannot be recovered.</div>
    
    <p>Activate your device to get started:</p>
    <a href="#" class="btn">🚀 Activate Now</a>
  `;
  return emailLayout({ content, title: 'Welcome to SupplySense' });
};

const trialExpiringSoon = ({ fullName, daysLeft, expiryDate, planDetails }) => {
  const content = `
    <h2 style="margin-bottom:8px;">⏰ Your Trial Expires in ${daysLeft} Days!</h2>
    <p style="color:#64748b;margin-bottom:20px;">Hi ${fullName},</p>
    <p>Your free trial of SupplySense ends on <strong>${new Date(expiryDate).toLocaleDateString()}</strong>. Don't lose access to your data and AI-powered insights.</p>
    
    <div class="card">
      <p style="font-weight:600;margin-bottom:8px;">Upgrade Options:</p>
      ${planDetails}
    </div>
    
    <p>Upgrade now to keep your account active:</p>
    <a href="#" class="btn">⚡ Upgrade Now</a>
    
    <div class="warning">After your trial expires, you will lose access to your dashboard until you upgrade. All your data will be preserved.</div>
  `;
  return emailLayout({ content, title: 'Trial Expiring Soon' });
};

const trialExpired = ({ fullName }) => {
  const content = `
    <h2 style="margin-bottom:8px;">Trial Expired</h2>
    <p style="color:#64748b;margin-bottom:20px;">Hi ${fullName},</p>
    <p>Your free trial of SupplySense has ended. Your data is safe and will be available when you upgrade.</p>
    <a href="#" class="btn">Upgrade to Continue</a>
  `;
  return emailLayout({ content, title: 'Trial Expired' });
};

const accountActivated = ({ fullName, licenseKey, plan }) => {
  const content = `
    <h2 style="margin-bottom:8px;">✅ Account Activated!</h2>
    <p style="color:#64748b;margin-bottom:20px;">Hi ${fullName},</p>
    <p>Your payment has been approved and your <strong>${plan}</strong> account is now active.</p>
    
    <div class="card">
      <p style="font-weight:600;margin-bottom:10px;">Your License Key:</p>
      <p style="font-family:monospace;font-size:1.1rem;background:#fff;padding:10px;border-radius:6px;text-align:center;letter-spacing:1px;">${licenseKey}</p>
    </div>
    
    <p>Activate your device to get started:</p>
    <a href="#" class="btn">🚀 Activate Now</a>
  `;
  return emailLayout({ content, title: 'Account Activated' });
};

const subscriptionRenewed = ({ fullName, plan, amount, currency, nextBillingDate }) => {
  const content = `
    <h2 style="margin-bottom:8px;">✅ Subscription Renewed</h2>
    <p style="color:#64748b;margin-bottom:20px;">Hi ${fullName},</p>
    <p>Your <strong>${plan}</strong> subscription has been renewed successfully.</p>
    <div class="card">
      <p><strong>Amount:</strong> ${currency} ${amount}</p>
      <p><strong>Next Billing:</strong> ${new Date(nextBillingDate).toLocaleDateString()}</p>
    </div>
  `;
  return emailLayout({ content, title: 'Subscription Renewed' });
};

const subscriptionFailed = ({ fullName, plan, reason }) => {
  const content = `
    <h2 style="margin-bottom:8px;">❌ Payment Failed</h2>
    <p style="color:#64748b;margin-bottom:20px;">Hi ${fullName},</p>
    <p>We were unable to process your payment for the <strong>${plan}</strong> plan.</p>
    <div class="danger">${reason || 'Please update your payment method to avoid service interruption.'}</div>
    <a href="#" class="btn">Update Payment Method</a>
  `;
  return emailLayout({ content, title: 'Payment Failed' });
};

const planChanged = ({ fullName, oldPlan, newPlan, billingCycle }) => {
  const content = `
    <h2 style="margin-bottom:8px;">Plan Updated</h2>
    <p style="color:#64748b;margin-bottom:20px;">Hi ${fullName},</p>
    <p>Your plan has been changed from <strong>${oldPlan}</strong> to <strong>${newPlan}</strong> (${billingCycle}).</p>
    <div class="success">The new plan features are now available in your dashboard.</div>
  `;
  return emailLayout({ content, title: 'Plan Updated' });
};

const accountSuspended = ({ fullName, reason }) => {
  const content = `
    <h2 style="margin-bottom:8px;">🚫 Account Suspended</h2>
    <p style="color:#64748b;margin-bottom:20px;">Hi ${fullName},</p>
    <p>Your account has been suspended.</p>
    ${reason ? `<div class="danger"><strong>Reason:</strong> ${reason}</div>` : ''}
    <p>Please contact support for assistance.</p>
  `;
  return emailLayout({ content, title: 'Account Suspended' });
};

const accountReactivated = ({ fullName }) => {
  const content = `
    <h2 style="margin-bottom:8px;">✅ Account Reactivated</h2>
    <p style="color:#64748b;margin-bottom:20px;">Hi ${fullName},</p>
    <p>Your account has been reactivated. You can now access your dashboard and all your data.</p>
    <div class="success">Welcome back! All your data is intact.</div>
  `;
  return emailLayout({ content, title: 'Account Reactivated' });
};

const paymentPendingApproval = ({ fullName, plan, amount, currency, paymentMethod }) => {
  const content = `
    <h2 style="margin-bottom:8px;">💳 New Payment Pending Approval</h2>
    <p><strong>Customer:</strong> ${fullName}</p>
    <p><strong>Plan:</strong> ${plan}</p>
    <p><strong>Amount:</strong> ${currency} ${amount}</p>
    <p><strong>Method:</strong> ${paymentMethod}</p>
    <p style="margin-top:16px;">Please review and approve or reject this payment in the admin panel.</p>
  `;
  return emailLayout({ content, title: 'Payment Pending' });
};

const passwordReset = ({ fullName, resetUrl }) => {
  const content = `
    <h2 style="margin-bottom:8px;">🔐 Password Reset</h2>
    <p style="color:#64748b;margin-bottom:20px;">Hi ${fullName},</p>
    <p>You requested a password reset. Click the button below to reset your password:</p>
    <a href="${resetUrl}" class="btn">Reset Password</a>
    <p style="margin-top:16px;font-size:.85rem;color:#94a3b8;">This link expires in 1 hour. If you did not request this, ignore this email.</p>
  `;
  return emailLayout({ content, title: 'Password Reset' });
};

const deviceVerification = ({ fullName, otp }) => {
  const content = `
    <h2 style="margin-bottom:8px;">📱 Device Verification</h2>
    <p style="color:#64748b;margin-bottom:20px;">Hi ${fullName},</p>
    <p>Use the code below to verify your device:</p>
    <p style="font-size:2rem;font-weight:700;text-align:center;letter-spacing:6px;margin:20px 0;color:#2563eb;">${otp}</p>
    <p style="font-size:.85rem;color:#94a3b8;">This code expires in 10 minutes.</p>
  `;
  return emailLayout({ content, title: 'Device Verification' });
};

const maintenanceNotice = ({ message, startTime, endTime }) => {
  const content = `
    <h2 style="margin-bottom:8px;">🔧 Scheduled Maintenance</h2>
    <p style="color:#64748b;margin-bottom:20px;">${message}</p>
    <div class="card">
      <p><strong>Start:</strong> ${new Date(startTime).toLocaleString()}</p>
      <p><strong>End:</strong> ${new Date(endTime).toLocaleString()}</p>
    </div>
    <div class="warning">The platform will be unavailable during this time. Please plan accordingly.</div>
  `;
  return emailLayout({ content, title: 'Scheduled Maintenance' });
};

const maintenanceStarted = ({ message, endTime }) => {
  const content = `
    <h2 style="margin-bottom:8px;">🚧 Maintenance in Progress</h2>
    <p style="color:#64748b;margin-bottom:20px;">${message}</p>
    <div class="card">
      <p><strong>Expected Completion:</strong> ${new Date(endTime).toLocaleString()}</p>
    </div>
    <p>The platform is currently unavailable. We'll notify you when maintenance is complete.</p>
  `;
  return emailLayout({ content, title: 'Maintenance in Progress' });
};

const maintenanceCompleted = ({ message }) => {
  const content = `
    <h2 style="margin-bottom:8px;">✅ Maintenance Complete</h2>
    <p style="color:#64748b;margin-bottom:20px;">${message || 'The platform is now fully operational.'}</p>
    <div class="success">All services have been restored. You can now access SupplySense normally.</div>
  `;
  return emailLayout({ content, title: 'Maintenance Complete' });
};

export {
  welcomeEmail,
  trialExpiringSoon,
  trialExpired,
  accountActivated,
  subscriptionRenewed,
  subscriptionFailed,
  planChanged,
  accountSuspended,
  accountReactivated,
  paymentPendingApproval,
  passwordReset,
  deviceVerification,
  maintenanceNotice,
  maintenanceStarted,
  maintenanceCompleted
};