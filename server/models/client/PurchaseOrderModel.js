import mongoose from 'mongoose';

const purchaseOrderSchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'ClientOrg', required: true },
    orderNumber: { type: String, required: true },
    supplierName: { type: String, default: 'N/A' },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    status: { type: String, enum: ['draft', 'submitted', 'approved', 'ordered', 'delivered', 'cancelled'], default: 'draft' },
    total: { type: Number, default: 0, min: 0 },
    orderDate: { type: Date, default: Date.now },
    expectedDelivery: { type: Date, default: null },
    items: [{ description: String, quantity: Number, unit: String, unitPrice: Number, totalPrice: Number }],
    notes: { type: String, default: '' },
    source: { type: String, default: 'manual' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

purchaseOrderSchema.index({ organizationId: 1, status: 1 });
purchaseOrderSchema.index({ organizationId: 1, orderNumber: 1 });

const PurchaseOrder = mongoose.model('PurchaseOrder', purchaseOrderSchema);
export default PurchaseOrder;