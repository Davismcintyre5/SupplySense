import ApiKey from '../../models/client/ApiKey.js';

// Get all API keys for the authenticated organization
export const getApiKeys = async (req, res) => {
  try {
    const apiKeys = await ApiKey.find({
      organizationId: req.user.organizationId || req.organization?._id,
      isActive: true
    })
    .select('-key -hash')
    .sort({ createdAt: -1 });

    res.json({
      success: true,
      apiKeys: apiKeys.map(k => ({
        _id: k._id,
        name: k.name,
        prefix: k.prefix,
        permissions: k.permissions,
        lastUsed: k.lastUsed,
        createdAt: k.createdAt,
        expiresAt: k.expiresAt,
        isActive: k.isActive
      }))
    });
  } catch (err) {
    console.error('Get API keys error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch API keys' });
  }
};

// Create a new API key
export const createApiKey = async (req, res) => {
  try {
    const { name, permissions } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Key name is required' });
    }

    // Check limit (max 5 active keys per org)
    const count = await ApiKey.countDocuments({
      organizationId: req.user.organizationId || req.organization?._id,
      isActive: true
    });

    if (count >= 5) {
      return res.status(400).json({ 
        success: false, 
        message: 'Maximum 5 active API keys allowed. Please revoke an existing key first.' 
      });
    }

    const { key, prefix, hash } = ApiKey.generateKey();

    const apiKey = await ApiKey.create({
      organizationId: req.user.organizationId || req.organization?._id,
      name: name.trim(),
      key,
      prefix,
      hash,
      permissions: permissions || ['read'],
      createdBy: req.user._id || req.user.id,
      expiresAt: req.body.expiresAt || null
    });

    res.status(201).json({
      success: true,
      apiKey: {
        _id: apiKey._id,
        name: apiKey.name,
        key,
        prefix: apiKey.prefix,
        permissions: apiKey.permissions,
        createdAt: apiKey.createdAt,
        expiresAt: apiKey.expiresAt,
        message: 'Make sure to copy your API key now. You won\'t be able to see it again!'
      }
    });
  } catch (err) {
    console.error('Create API key error:', err);
    res.status(500).json({ success: false, message: 'Failed to create API key' });
  }
};

// Revoke/Delete an API key
export const revokeApiKey = async (req, res) => {
  try {
    const { id } = req.params;

    const apiKey = await ApiKey.findOne({
      _id: id,
      organizationId: req.user.organizationId || req.organization?._id
    });

    if (!apiKey) {
      return res.status(404).json({ success: false, message: 'API key not found' });
    }

    apiKey.isActive = false;
    await apiKey.save();

    res.json({ success: true, message: 'API key revoked successfully' });
  } catch (err) {
    console.error('Revoke API key error:', err);
    res.status(500).json({ success: false, message: 'Failed to revoke API key' });
  }
};