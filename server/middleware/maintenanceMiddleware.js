import SystemSettings from '../models/admin/SystemSettingsModel.js';

let cachedSettings = null;
let cachedAt = 0;

const maintenanceMiddleware = async (req, res, next) => {
  try {
    const publicPaths = [
      '/api/client/auth/public-settings',
      '/api/client/auth/register',
      '/api/client/auth/register-with-payment',
      '/api/client/auth/login',
      '/api/client/auth/forgot-password',
      '/api/client/auth/reset-password',
      '/api/client/auth/activate-license',
      '/api/landing/chat',
      '/api/admin/auth/login',
      '/api/admin/auth/forgot-password',
      '/api/admin/auth/reset-password',
      '/health',
      '/api/health',
      '/',
      '/api'
    ];

    const isPublic = publicPaths.some(p => {
      if (p === '/' || p === '/api') return req.path === p;
      return req.path === p || req.path.startsWith(p + '/');
    });

    if (isPublic) return next();

    const now = Date.now();
    if (!cachedSettings || (now - cachedAt) > 30000) {
      const settings = await SystemSettings.getSettings();
      cachedSettings = settings?.maintenance;
      cachedAt = now;
    }

    const maintenance = cachedSettings;

    if (!maintenance?.enabled) return next();

    if (req.path.startsWith('/api/admin')) return next();

    res.status(503).json({
      message: maintenance.message || 'The platform is currently undergoing scheduled maintenance. Please try again later.',
      maintenance: true,
      endTime: maintenance.endTime || null
    });
  } catch (error) {
    next();
  }
};

export default maintenanceMiddleware;