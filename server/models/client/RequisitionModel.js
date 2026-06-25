import mongoose from 'mongoose';

const requisitionSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientOrg',
      required: true
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: true
    },
    supplierName: {
      type: String,
      required: true
    },
    items: [{
      productName: { type: String, required: true },
      quantity: { type: Number, required: true, min: 1 },
      unit: { type: String, default: 'pcs' },
      estimatedUnitPrice: { type: Number, default: 0 }
    }],
    reason: {
      type: String,
      default: ''
    },
    requestedBy: {
      type: String,
      default: ''
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium'
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'converted_to_po', 'cancelled'],
      default: 'pending'
    },
    convertedToPO: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PurchaseOrder',
      default: null
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientUser',
      default: null
    },
    approvedAt: {
      type: Date,
      default: null
    },
    rejectionReason: {
      type: String,
      default: ''
    },
    notes: {
      type: String,
      default: ''
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  { timestamps: true }
);

requisitionSchema.index({ organizationId: 1, status: 1 });
requisitionSchema.index({ organizationId: 1, supplierId: 1 });
requisitionSchema.index({ organizationId: 1, createdAt: -1 });

const Requisition = mongoose.models.Requisition || mongoose.model('Requisition', requisitionSchema);
export default Requisition;