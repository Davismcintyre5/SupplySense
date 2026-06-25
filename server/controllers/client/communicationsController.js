import Communication from '../../models/client/CommunicationModel.js';
import AuditLog from '../../models/admin/AuditLogModel.js';

const getCommunications = async (req, res) => {
  try {
    const tenantId = req.user.organizationId;
    const { page = 1, limit = 20, type, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const query = { organizationId: tenantId };
    if (type && type !== 'all') query.type = type;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { referenceNumber: { $regex: search, $options: 'i' } }
      ];
    }
    const [communications, total] = await Promise.all([
      Communication.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Communication.countDocuments(query)
    ]);
    res.json({ data: communications, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const createCommunication = async (req, res) => {
  try {
    const comm = await Communication.create({ ...req.body, organizationId: req.user.organizationId, createdBy: req.user._id });
    await AuditLog.create({
      organizationId: req.user.organizationId, action: 'Communication created', actionType: 'system_event',
      performedBy: req.user._id, performedByModel: 'ClientUser', targetId: comm._id,
      description: `${comm.type} document created: ${comm.title}`, severity: 'info'
    });
    res.status(201).json(comm);
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const updateCommunication = async (req, res) => {
  try {
    const comm = await Communication.findOneAndUpdate(
      { _id: req.params.id, organizationId: req.user.organizationId },
      req.body, { new: true }
    );
    if (!comm) return res.status(404).json({ message: 'Not found.' });
    res.json(comm);
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const deleteCommunication = async (req, res) => {
  try {
    const comm = await Communication.findOneAndDelete({ _id: req.params.id, organizationId: req.user.organizationId });
    if (!comm) return res.status(404).json({ message: 'Not found.' });
    res.json({ message: 'Deleted.' });
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const sendCommunication = async (req, res) => {
  try {
    const { email } = req.body;
    const comm = await Communication.findOne({ _id: req.params.id, organizationId: req.user.organizationId });
    if (!comm) return res.status(404).json({ message: 'Not found.' });
    comm.status = 'sent';
    await comm.save();
    res.json({ message: `Sent to ${email}` });
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

export { getCommunications, createCommunication, updateCommunication, deleteCommunication, sendCommunication };