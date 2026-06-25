import mongoose from 'mongoose';
import crypto from 'crypto';

const apiKeySchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientOrg',
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    key: {
      type: String,
      required: true,
      unique: true
    },
    prefix: {
      type: String,
      required: true
    },
    hash: {
      type: String,
      required: true,
      select: false
    },
    permissions: {
      type: [String],
      enum: ['read', 'write', 'delete', 'admin'],
      default: ['read']
    },
    lastUsed: {
      type: Date,
      default: null
    },
    expiresAt: {
      type: Date,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: true }
);

// Generate API key
apiKeySchema.statics.generateKey = function () {
  const key = 'sk_' + crypto.randomBytes(32).toString('hex');
  const prefix = key.substring(0, 12);
  const hash = crypto.createHash('sha256').update(key).digest('hex');
  return { key, prefix, hash };
};

const ApiKey = mongoose.model('ApiKey', apiKeySchema);

export default ApiKey;