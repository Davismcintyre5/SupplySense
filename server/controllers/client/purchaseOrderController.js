import PurchaseOrder from '../../models/client/PurchaseOrderModel.js';
import Supplier from '../../models/client/SupplierModel.js';
import ClientAuditLog from '../../models/client/AuditLogModel.js';

// Get all purchase orders
export const getPurchaseOrders = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { page = 1, limit = 20, status, search, startDate, endDate, supplierId } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const query = { organizationId };
    if (status) query.status = status;
    if (supplierId) query.supplierId = supplierId;
    if (startDate || endDate) {
      query.orderDate = {};
      if (startDate) query.orderDate.$gte = new Date(startDate);
      if (endDate) query.orderDate.$lte = new Date(endDate);
    }
    if (search) {
      query.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { supplierName: { $regex: search, $options: 'i' } }
      ];
    }

    const [orders, total] = await Promise.all([
      PurchaseOrder.find(query)
        .populate('supplierId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      PurchaseOrder.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get purchase orders error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Get single purchase order
export const getPurchaseOrderById = async (req, res) => {
  try {
    const po = await PurchaseOrder.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId
    }).populate('supplierId', 'name email phone');

    if (!po) {
      return res.status(404).json({ message: 'Purchase order not found.' });
    }

    res.json({ success: true, data: po });
  } catch (error) {
    console.error('Get purchase order error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Create purchase order
export const createPurchaseOrder = async (req, res) => {
  try {
    const { supplierId, supplierName, orderDate, expectedDelivery, items, notes } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ message: 'At least one item is required.' });
    }

    const orderNumber = `PO-${Date.now()}`;
    
    const computedItems = items.map(item => ({
      ...item,
      totalPrice: (item.quantity || 0) * (item.unitPrice || 0)
    }));

    const total = computedItems.reduce((sum, item) => sum + item.totalPrice, 0);

    const po = await PurchaseOrder.create({
      organizationId: req.user.organizationId,
      orderNumber,
      supplierId: supplierId || null,
      supplierName: supplierName || 'N/A',
      orderDate: orderDate || new Date(),
      expectedDelivery: expectedDelivery || null,
      items: computedItems,
      total,
      notes: notes || '',
      status: 'draft'
    });

    await ClientAuditLog.create({
      organizationId: req.user.organizationId,
      action: 'Purchase order created',
      entity: 'PurchaseOrder',
      entityId: po._id,
      performedBy: req.user._id,
      performedByName: req.user.fullName,
      details: { orderNumber, supplierName: supplierName || 'N/A', itemCount: computedItems.length, total },
      ipAddress: req.ip,
      severity: 'info'
    });

    res.status(201).json({ success: true, data: po });
  } catch (error) {
    console.error('Create purchase order error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Update purchase order
export const updatePurchaseOrder = async (req, res) => {
  try {
    const po = await PurchaseOrder.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId
    });

    if (!po) {
      return res.status(404).json({ message: 'Purchase order not found.' });
    }

    if (['delivered', 'cancelled'].includes(po.status)) {
      return res.status(400).json({ message: `Cannot update a ${po.status} order.` });
    }

    const allowedFields = ['supplierName', 'supplierId', 'orderDate', 'expectedDelivery', 'items', 'notes', 'status'];
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        if (field === 'items') {
          po.items = req.body.items.map(item => ({
            ...item,
            totalPrice: (item.quantity || 0) * (item.unitPrice || 0)
          }));
          po.total = po.items.reduce((sum, item) => sum + item.totalPrice, 0);
        } else {
          po[field] = req.body[field];
        }
      }
    });

    await po.save();

    await ClientAuditLog.create({
      organizationId: req.user.organizationId,
      action: 'Purchase order updated',
      entity: 'PurchaseOrder',
      entityId: po._id,
      performedBy: req.user._id,
      performedByName: req.user.fullName,
      details: { orderNumber: po.orderNumber, updatedFields: Object.keys(req.body) },
      ipAddress: req.ip,
      severity: 'info'
    });

    res.json({ success: true, data: po });
  } catch (error) {
    console.error('Update purchase order error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Update PO status
export const updatePurchaseOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['draft', 'submitted', 'approved', 'ordered', 'delivered', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status.' });
    }

    const po = await PurchaseOrder.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId
    });

    if (!po) {
      return res.status(404).json({ message: 'Purchase order not found.' });
    }

    const oldStatus = po.status;
    po.status = status;
    await po.save();

    await ClientAuditLog.create({
      organizationId: req.user.organizationId,
      action: 'PO status changed',
      entity: 'PurchaseOrder',
      entityId: po._id,
      performedBy: req.user._id,
      performedByName: req.user.fullName,
      details: { orderNumber: po.orderNumber, oldStatus, newStatus: status },
      ipAddress: req.ip,
      severity: status === 'cancelled' ? 'warning' : 'info'
    });

    res.json({ success: true, data: po });
  } catch (error) {
    console.error('Update PO status error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Receive goods
export const receiveGoods = async (req, res) => {
  try {
    const { warehouse, quantities } = req.body;
    const organizationId = req.user.organizationId;

    const po = await PurchaseOrder.findOne({
      _id: req.params.id,
      organizationId
    });

    if (!po) {
      return res.status(404).json({ message: 'Purchase order not found.' });
    }

    if (po.status === 'delivered') {
      return res.status(400).json({ message: 'Order already fully received.' });
    }

    if (po.status === 'cancelled') {
      return res.status(400).json({ message: 'Cannot receive a cancelled order.' });
    }

    let allReceived = true;
    let totalReceived = 0;
    
    po.items.forEach((item, index) => {
      const received = parseInt(quantities?.[index] || 0);
      if (received > 0) {
        item.receivedQuantity = (item.receivedQuantity || 0) + received;
        totalReceived += received;
      }
      if ((item.receivedQuantity || 0) < item.quantity) {
        allReceived = false;
      }
    });

    if (totalReceived === 0) {
      return res.status(400).json({ message: 'No quantities specified for receiving.' });
    }

    if (allReceived) {
      po.status = 'delivered';
    } else if (po.items.some(item => (item.receivedQuantity || 0) > 0)) {
      po.status = 'ordered';
    }

    await po.save();

    await ClientAuditLog.create({
      organizationId,
      action: 'Goods received',
      entity: 'PurchaseOrder',
      entityId: po._id,
      performedBy: req.user._id,
      performedByName: req.user.fullName,
      details: { 
        orderNumber: po.orderNumber, 
        warehouse: warehouse || 'N/A',
        totalReceived,
        allReceived,
        newStatus: po.status
      },
      ipAddress: req.ip,
      severity: 'info'
    });

    res.json({
      success: true,
      message: allReceived ? 'All goods received. Order marked as delivered.' : 'Goods received successfully.',
      data: po
    });
  } catch (error) {
    console.error('Receive goods error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Delete purchase order
export const deletePurchaseOrder = async (req, res) => {
  try {
    const po = await PurchaseOrder.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId
    });

    if (!po) {
      return res.status(404).json({ message: 'Purchase order not found.' });
    }

    if (!['draft', 'cancelled'].includes(po.status)) {
      return res.status(400).json({ message: 'Only draft or cancelled orders can be deleted.' });
    }

    await PurchaseOrder.deleteOne({ _id: po._id });

    await ClientAuditLog.create({
      organizationId: req.user.organizationId,
      action: 'Purchase order deleted',
      entity: 'PurchaseOrder',
      entityId: po._id,
      performedBy: req.user._id,
      performedByName: req.user.fullName,
      details: { orderNumber: po.orderNumber, status: po.status },
      ipAddress: req.ip,
      severity: 'warning'
    });

    res.json({ success: true, message: 'Purchase order deleted.' });
  } catch (error) {
    console.error('Delete purchase order error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Get suppliers list (for dropdowns)
export const getSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.find({
      organizationId: req.user.organizationId,
      isActive: true
    })
    .select('name email phone reliabilityScore')
    .sort({ name: 1 });

    res.json({ success: true, data: suppliers });
  } catch (error) {
    console.error('Get suppliers error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};