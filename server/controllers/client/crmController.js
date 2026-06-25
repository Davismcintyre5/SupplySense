import Lead from '../../models/client/LeadModel.js';
import AuditLog from '../../models/admin/AuditLogModel.js';

const getLeads = async (req, res) => {
  try {
    const tenantId = req.user.organizationId;
    const { page = 1, limit = 50, stage, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const query = { organizationId: tenantId, isActive: true };
    if (stage) query.stage = stage;
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } }
      ];
    }
    const [leads, total] = await Promise.all([
      Lead.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Lead.countDocuments(query)
    ]);
    res.json({ leads, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const createLead = async (req, res) => {
  try {
    const lead = await Lead.create({ ...req.body, organizationId: req.user.organizationId });
    await AuditLog.create({
      organizationId: req.user.organizationId, action: 'Lead created', actionType: 'customer_created',
      performedBy: req.user._id, performedByModel: 'ClientUser', targetId: lead._id,
      description: `Lead ${lead.firstName} ${lead.lastName} created`, severity: 'info'
    });
    res.status(201).json(lead);
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const updateLead = async (req, res) => {
  try {
    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, organizationId: req.user.organizationId },
      req.body, { new: true }
    );
    if (!lead) return res.status(404).json({ message: 'Lead not found.' });
    res.json(lead);
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const updateLeadStage = async (req, res) => {
  try {
    const { stage } = req.body;
    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, organizationId: req.user.organizationId },
      { stage }, { new: true }
    );
    if (!lead) return res.status(404).json({ message: 'Lead not found.' });
    await AuditLog.create({
      organizationId: req.user.organizationId, action: 'Lead stage updated', actionType: 'customer_updated',
      performedBy: req.user._id, performedByModel: 'ClientUser', targetId: lead._id,
      description: `Lead ${lead.firstName} ${lead.lastName} moved to ${stage}`, severity: 'info'
    });
    res.json(lead);
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const deleteLead = async (req, res) => {
  try {
    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, organizationId: req.user.organizationId },
      { isActive: false }, { new: true }
    );
    if (!lead) return res.status(404).json({ message: 'Lead not found.' });
    res.json({ message: 'Lead deleted.' });
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const getCRMStats = async (req, res) => {
  try {
    const tenantId = req.user.organizationId;
    const [total, won, lost, pipelineValue, wonValue] = await Promise.all([
      Lead.countDocuments({ organizationId: tenantId, isActive: true }),
      Lead.countDocuments({ organizationId: tenantId, isActive: true, stage: 'won' }),
      Lead.countDocuments({ organizationId: tenantId, isActive: true, stage: 'lost' }),
      Lead.aggregate([{ $match: { organizationId: tenantId, isActive: true } }, { $group: { _id: null, total: { $sum: '$value' } } }]),
      Lead.aggregate([{ $match: { organizationId: tenantId, isActive: true, stage: 'won' } }, { $group: { _id: null, total: { $sum: '$value' } } }])
    ]);
    const conversionRate = total > 0 ? Math.round((won / total) * 100) : 0;
    res.json({
      total, won, lost, conversionRate,
      totalValue: pipelineValue[0]?.total || 0,
      wonValue: wonValue[0]?.total || 0
    });
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

export { getLeads, createLead, updateLead, updateLeadStage, deleteLead, getCRMStats };