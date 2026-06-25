import mongoose from 'mongoose';

const clientAuditLogSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientOrg',
      required: true,
      index: true
    },
    action: {
      type: String,
      required: true
    },
    entity: {
      type: String,
      required: true
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientUser',
      default: null
    },
    performedByName: {
      type: String,
      default: 'System'
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    ipAddress: {
      type: String,
      default: null
    },
    severity: {
      type: String,
      enum: ['info', 'warning', 'error'],
      default: 'info'
    }
  },
  { timestamps: true }
);

clientAuditLogSchema.index({ organizationId: 1, createdAt: -1 });
clientAuditLogSchema.index({ organizationId: 1, entity: 1 });

const ClientAuditLog = mongoose.models.ClientAuditLog || mongoose.model('ClientAuditLog', clientAuditLogSchema);

export default ClientAuditLog;