import Requisition from '../../models/client/RequisitionModel.js';
import PurchaseOrder from '../../models/client/PurchaseOrderModel.js';
import Supplier from '../../models/client/SupplierModel.js';
import ClientAuditLog from '../../models/client/AuditLogModel.js';

// Get all requisitions
export const getRequisitions = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { page = 1, limit = 20, status, priority, supplierId } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const query = { organizationId };
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (supplierId) query.supplierId = supplierId;

    const [requisitions, total] = await Promise.all([
      Requisition.find(query)
        .populate('supplierId', 'name email')
        .populate('convertedToPO', 'orderNumber status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Requisition.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: requisitions,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (error) {
    console.error('Get requisitions error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Create requisition
export const createRequisition = async (req, res) => {
  try {
    const { supplierId, items, reason, requestedBy, priority, notes } = req.body;

    if (!supplierId || !items || !items.length) {
      return res.status(400).json({ message: 'Supplier and at least one item are required.' });
    }

    const supplier = await Supplier.findOne({ _id: supplierId, organizationId: req.user.organizationId });
    if (!supplier) {
      return res.status(404).json({ message: 'Supplier not found.' });
    }

    const requisition = await Requisition.create({
      organizationId: req.user.organizationId,
      supplierId,
      supplierName: supplier.name,
      items,
      reason: reason || '',
      requestedBy: requestedBy || req.user.fullName,
      priority: priority || 'medium',
      notes: notes || ''
    });

    await ClientAuditLog.create({
      organizationId: req.user.organizationId,
      action: 'Requisition created',
      entity: 'Requisition',
      entityId: requisition._id,
      performedBy: req.user._id,
      performedByName: req.user.fullName,
      details: { supplierName: supplier.name, itemCount: items.length },
      ipAddress: req.ip,
      severity: 'info'
    });

    res.status(201).json({ success: true, data: requisition });
  } catch (error) {
    console.error('Create requisition error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Approve requisition
export const approveRequisition = async (req, res) => {
  try {
    const requisition = await Requisition.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      status: 'pending'
    });

    if (!requisition) {
      return res.status(404).json({ message: 'Pending requisition not found.' });
    }

    requisition.status = 'approved';
    requisition.approvedBy = req.user._id;
    requisition.approvedAt = new Date();
    await requisition.save();

    await ClientAuditLog.create({
      organizationId: req.user.organizationId,
      action: 'Requisition approved',
      entity: 'Requisition',
      entityId: requisition._id,
      performedBy: req.user._id,
      performedByName: req.user.fullName,
      details: { supplierName: requisition.supplierName },
      ipAddress: req.ip,
      severity: 'info'
    });

    res.json({ success: true, data: requisition });
  } catch (error) {
    console.error('Approve requisition error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Convert requisition to Purchase Order
export const convertToPO = async (req, res) => {
  try {
    const requisition = await Requisition.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      status: 'approved'
    });

    if (!requisition) {
      return res.status(404).json({ message: 'Approved requisition not found.' });
    }

    const orderNumber = `PO-${Date.now()}`;
    const items = requisition.items.map(item => ({
      description: item.productName,
      quantity: item.quantity,
      unit: item.unit,
      unitPrice: item.estimatedUnitPrice,
      totalPrice: item.quantity * item.estimatedUnitPrice
    }));

    const total = items.reduce((sum, item) => sum + item.totalPrice, 0);

    const po = await PurchaseOrder.create({
      organizationId: req.user.organizationId,
      orderNumber,
      supplierName: requisition.supplierName,
      supplierId: requisition.supplierId,
      status: 'draft',
      total,
      items,
      notes: `Converted from requisition: ${requisition._id}`,
      metadata: { requisitionId: requisition._id }
    });

    requisition.status = 'converted_to_po';
    requisition.convertedToPO = po._id;
    await requisition.save();

    await ClientAuditLog.create({
      organizationId: req.user.organizationId,
      action: 'Requisition converted to PO',
      entity: 'PurchaseOrder',
      entityId: po._id,
      performedBy: req.user._id,
      performedByName: req.user.fullName,
      details: { 
        requisitionId: requisition._id.toString(),
        orderNumber,
        supplierName: requisition.supplierName,
        total
      },
      ipAddress: req.ip,
      severity: 'info'
    });

    res.json({ success: true, data: { requisition, purchaseOrder: po } });
  } catch (error) {
    console.error('Convert to PO error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Reject requisition
export const rejectRequisition = async (req, res) => {
  try {
    const { reason } = req.body;
    
    const requisition = await Requisition.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      status: 'pending'
    });

    if (!requisition) {
      return res.status(404).json({ message: 'Pending requisition not found.' });
    }

    requisition.status = 'rejected';
    requisition.rejectionReason = reason || '';
    await requisition.save();

    await ClientAuditLog.create({
      organizationId: req.user.organizationId,
      action: 'Requisition rejected',
      entity: 'Requisition',
      entityId: requisition._id,
      performedBy: req.user._id,
      performedByName: req.user.fullName,
      details: { supplierName: requisition.supplierName, reason: reason || 'No reason provided' },
      ipAddress: req.ip,
      severity: 'warning'
    });

    res.json({ success: true, data: requisition });
  } catch (error) {
    console.error('Reject requisition error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Delete requisition
export const deleteRequisition = async (req, res) => {
  try {
    const requisition = await Requisition.findOneAndDelete({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      status: { $in: ['pending', 'rejected', 'cancelled'] }
    });

    if (!requisition) {
      return res.status(404).json({ message: 'Requisition not found or cannot be deleted.' });
    }

    await ClientAuditLog.create({
      organizationId: req.user.organizationId,
      action: 'Requisition deleted',
      entity: 'Requisition',
      entityId: requisition._id,
      performedBy: req.user._id,
      performedByName: req.user.fullName,
      details: { supplierName: requisition.supplierName },
      ipAddress: req.ip,
      severity: 'warning'
    });

    res.json({ success: true, message: 'Requisition deleted.' });
  } catch (error) {
    console.error('Delete requisition error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};