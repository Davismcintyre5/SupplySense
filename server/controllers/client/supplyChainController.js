import PurchaseOrder from '../../models/client/PurchaseOrderModel.js';
import Supplier from '../../models/client/SupplierModel.js';
import AuditLog from '../../models/admin/AuditLogModel.js';

const getPurchaseOrders = async (req, res) => {
  try {
    const tenantId = req.user.organizationId;
    const { page = 1, limit = 20, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const query = { organizationId: tenantId };
    if (status) query.status = status;
    const [orders, total] = await Promise.all([
      PurchaseOrder.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      PurchaseOrder.countDocuments(query)
    ]);
    res.json({ data: orders, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const createPurchaseOrder = async (req, res) => {
  try {
    const po = await PurchaseOrder.create({ ...req.body, organizationId: req.user.organizationId });
    await AuditLog.create({
      organizationId: req.user.organizationId, action: 'PO created', actionType: 'order_created',
      performedBy: req.user._id, performedByModel: 'ClientUser', targetId: po._id,
      description: `Purchase Order ${po.orderNumber} created`, severity: 'info'
    });
    res.status(201).json(po);
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const updatePurchaseOrder = async (req, res) => {
  try {
    const po = await PurchaseOrder.findOneAndUpdate(
      { _id: req.params.id, organizationId: req.user.organizationId },
      req.body, { new: true }
    );
    if (!po) return res.status(404).json({ message: 'Not found.' });
    res.json(po);
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const deletePurchaseOrder = async (req, res) => {
  try {
    const po = await PurchaseOrder.findOneAndDelete({ _id: req.params.id, organizationId: req.user.organizationId });
    if (!po) return res.status(404).json({ message: 'Not found.' });
    res.json({ message: 'Deleted.' });
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

const getSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.find({ organizationId: req.user.organizationId, isActive: true }).sort({ name: 1 });
    res.json(suppliers);
  } catch (error) { res.status(500).json({ message: 'Internal server error.' }); }
};

export { getPurchaseOrders, createPurchaseOrder, updatePurchaseOrder, deletePurchaseOrder, getSuppliers };