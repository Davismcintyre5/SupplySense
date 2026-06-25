import AuditLog from '../../models/client/AuditLog.js';

// Get audit logs with filtering and pagination
export const getAuditLogs = async (req, res) => {
  try {
    const organizationId = req.user?.organizationId || req.organization?._id;
    const {
      page = 1,
      limit = 50,
      action,
      entity,
      severity,
      performedBy,
      startDate,
      endDate,
      search
    } = req.query;

    const query = { organizationId };

    if (action) query.action = { $regex: action, $options: 'i' };
    if (entity) query.entity = entity;
    if (severity) query.severity = severity;
    if (performedBy) query.performedBy = performedBy;
    
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    if (search) {
      query.$or = [
        { action: { $regex: search, $options: 'i' } },
        { entity: { $regex: search, $options: 'i' } },
        { performedByName: { $regex: search, $options: 'i' } },
        { 'details.description': { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [logs, total] = await Promise.all([
      AuditLog.find(query)
        .populate('performedBy', 'fullName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      AuditLog.countDocuments(query)
    ]);

    res.json({
      success: true,
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Get audit logs error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch audit logs' });
  }
};

// Get audit log stats
export const getAuditStats = async (req, res) => {
  try {
    const organizationId = req.user?.organizationId || req.organization?._id;

    const [totalLogs, todayLogs, severityBreakdown, topActions] = await Promise.all([
      AuditLog.countDocuments({ organizationId }),
      AuditLog.countDocuments({
        organizationId,
        createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) }
      }),
      AuditLog.aggregate([
        { $match: { organizationId: new mongoose.Types.ObjectId(organizationId) } },
        { $group: { _id: '$severity', count: { $sum: 1 } } }
      ]),
      AuditLog.aggregate([
        { $match: { organizationId: new mongoose.Types.ObjectId(organizationId) } },
        { $group: { _id: '$action', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ])
    ]);

    const severityMap = {};
    severityBreakdown.forEach(s => { severityMap[s._id] = s.count; });

    res.json({
      success: true,
      stats: {
        total: totalLogs,
        today: todayLogs,
        severity: severityMap,
        topActions: topActions.map(a => ({ action: a._id, count: a.count }))
      }
    });
  } catch (err) {
    console.error('Get audit stats error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch stats' });
  }
};

// Helper function to create audit log (use in other controllers)
export const createAuditLog = async ({
  organizationId,
  action,
  entity,
  entityId = null,
  performedBy = null,
  performedByName = 'System',
  details = {},
  changes = null,
  ipAddress = null,
  userAgent = null,
  severity = 'info',
  metadata = {}
}) => {
  try {
    await AuditLog.create({
      organizationId,
      action,
      entity,
      entityId,
      performedBy,
      performedByName,
      details,
      changes,
      ipAddress,
      userAgent,
      severity,
      metadata
    });
  } catch (err) {
    console.error('Failed to create audit log:', err);
  }
};