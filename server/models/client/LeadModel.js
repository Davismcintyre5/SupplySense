import mongoose from 'mongoose';

const leadSchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'ClientOrg', required: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, default: '' },
    phone: { type: String, default: '' },
    company: { type: String, default: '', trim: true },
    stage: { type: String, enum: ['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost'], default: 'lead' },
    value: { type: Number, default: 0, min: 0 },
    source: { type: String, enum: ['website', 'referral', 'social', 'email', 'call', 'other'], default: 'other' },
    notes: { type: String, default: '' },
    assignedToName: { type: String, default: '' },
    source: { type: String, default: 'manual' },
    isActive: { type: Boolean, default: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

leadSchema.index({ organizationId: 1, stage: 1 });
leadSchema.index({ organizationId: 1, email: 1 });

const Lead = mongoose.model('Lead', leadSchema);
export default Lead;