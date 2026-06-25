import mongoose from 'mongoose';

const communicationSchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'ClientOrg', required: true },
    type: {
      type: String,
      enum: ['memo', 'letter', 'notice', 'circular', 'report', 'proposal', 'requisition', 'minutes'],
      default: 'memo'
    },
    title: { type: String, required: true, trim: true },
    date: { type: Date, default: Date.now },
    referenceNumber: { type: String, unique: true },
    status: { type: String, enum: ['draft', 'sent', 'printed', 'archived'], default: 'draft' },
    content: { type: mongoose.Schema.Types.Mixed, default: {} },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'ClientUser', default: null },
    source: { type: String, default: 'manual' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

communicationSchema.index({ organizationId: 1, type: 1 });
communicationSchema.index({ organizationId: 1, status: 1 });
communicationSchema.index({ referenceNumber: 1 });

communicationSchema.pre('validate', async function (next) {
  if (this.isNew) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.referenceNumber = `COM-${timestamp}-${random}`;
  }
  next();
});

const Communication = mongoose.model('Communication', communicationSchema);
export default Communication;