import { sendEmail as sendViaProvider } from './emailProvider.js';
import {
  welcomeEmail, trialExpiringSoon, trialExpired, accountActivated,
  subscriptionRenewed, subscriptionFailed, planChanged,
  accountSuspended, accountReactivated, paymentPendingApproval,
  passwordReset, deviceVerification
} from './emailTemplates.js';




export const sendWelcomeEmail = async (to, data) => {
  const html = welcomeEmail(data);
  return sendEmail({ to, subject: 'Welcome to SupplySense', htmlBody: html });
};

export const sendTrialExpiringEmail = async (to, data) => {
  const html = trialExpiringSoon(data);
  return sendEmail({ to, subject: `Your trial expires in ${data.daysLeft} days`, htmlBody: html });
};

export const sendTrialExpiredEmail = async (to, data) => {
  const html = trialExpired(data);
  return sendEmail({ to, subject: 'Your trial has expired', htmlBody: html });
};

export const sendAccountActivatedEmail = async (to, data) => {
  const html = accountActivated(data);
  return sendEmail({ to, subject: 'Your SupplySense account is active', htmlBody: html });
};

export const sendSubscriptionRenewedEmail = async (to, data) => {
  const html = subscriptionRenewed(data);
  return sendEmail({ to, subject: 'Subscription renewed', htmlBody: html });
};

export const sendSubscriptionFailedEmail = async (to, data) => {
  const html = subscriptionFailed(data);
  return sendEmail({ to, subject: 'Payment failed', htmlBody: html });
};

export const sendPlanChangedEmail = async (to, data) => {
  const html = planChanged(data);
  return sendEmail({ to, subject: 'Plan updated', htmlBody: html });
};

export const sendAccountSuspendedEmail = async (to, data) => {
  const html = accountSuspended(data);
  return sendEmail({ to, subject: 'Account suspended', htmlBody: html });
};

export const sendAccountReactivatedEmail = async (to, data) => {
  const html = accountReactivated(data);
  return sendEmail({ to, subject: 'Account reactivated', htmlBody: html });
};

export const sendPaymentPendingEmail = async (to, data) => {
  const html = paymentPendingApproval(data);
  return sendEmail({ to, subject: 'New payment pending approval', htmlBody: html });
};

export const sendPasswordResetEmail = async (to, resetUrl, fullName) => {
  const html = passwordReset({ fullName, resetUrl });
  return sendEmail({ to, subject: 'Password reset request', htmlBody: html });
};

export const sendDeviceVerificationEmail = async (to, otp, fullName) => {
  const html = deviceVerification({ fullName, otp });
  return sendEmail({ to, subject: 'Device verification code', htmlBody: html });
};

export const sendLicenseKeyEmail = async (to, data) => {
  const html = accountActivated(data);
  return sendEmail({ to, subject: 'Your SupplySense License Key', htmlBody: html });
};

export const sendPaymentConfirmationEmail = async (to, data) => {
  return sendEmail({
    to,
    subject: 'Payment received',
    htmlBody: `<h2>Payment Received</h2><p>We received your payment of ${data.currency} ${data.amount} for the ${data.plan} plan.</p><p>Your license key will be sent after verification.</p>`
  });
};

export const sendAlertEmail = async (to, { title, message, alertType }) => {
  const html = `<h2>${title}</h2><p>${message}</p><p>Alert type: ${alertType}</p>`;
  return sendEmail({ to, subject: `[${alertType}] ${title}`, htmlBody: html });
};

export const sendEmail = async (options) => {
  return sendViaProvider(options);
};