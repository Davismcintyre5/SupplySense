import ClientUser from '../../models/client/ClientUserModel.js';
import ClientOrg from '../../models/admin/ClientOrgModel.js';
import AuditLog from '../../models/admin/AuditLogModel.js';
import { sendEmail } from '../../services/notification/emailProvider.js';

const getUsers = async (req, res) => {
  try {
    const users = await ClientUser.find({ organizationId: req.user.organizationId })
      .select('-password -loginAttempts -lockUntil -resetPasswordToken -resetPasswordExpires -verificationToken')
      .sort({ fullName: 1 });
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const getUserById = async (req, res) => {
  try {
    const user = await ClientUser.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId
    }).select('-password -loginAttempts -lockUntil');

    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const createUser = async (req, res) => {
  try {
    const { fullName, email, phone, password, role, department } = req.body;

    if (!fullName || !email || !password || !role) {
      return res.status(400).json({ message: 'Full name, email, password, and role are required.' });
    }

    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can create users.' });
    }

    const existing = await ClientUser.findOne({ organizationId: req.user.organizationId, email: email.toLowerCase() });
    if (existing) return res.status(400).json({ message: 'User with this email already exists.' });

    const org = await ClientOrg.findById(req.user.organizationId);

    const user = await ClientUser.create({
      organizationId: req.user.organizationId,
      fullName,
      email: email.toLowerCase(),
      password,
      role,
      department: department || 'other',
      phone: phone || '',
      createdBy: req.user._id
    });

    // Send welcome email to new user
    if (email) {
      const html = `
        <div style="font-family:'Segoe UI',system-ui,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.06);">
          <div style="background:linear-gradient(135deg,#1e3a8a,#2563eb);padding:28px 32px;text-align:center;">
            <h1 style="color:#fff;font-size:1.3rem;margin:0;">SupplySense</h1>
          </div>
          <div style="padding:32px;">
            <h2 style="color:#1e293b;margin-bottom:8px;">👋 Welcome to ${org?.organizationName || 'SupplySense'}</h2>
            <p style="color:#64748b;">Hi ${fullName},</p>
            <p style="color:#475569;">An administrator has added you to the SupplySense platform.</p>
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:16px 0;">
              <p style="margin:4px 0;"><strong>Role:</strong> ${role}</p>
              <p style="margin:4px 0;"><strong>Department:</strong> ${department || 'other'}</p>
              <p style="margin:4px 0;"><strong>Email:</strong> ${email}</p>
            </div>
            <p style="color:#475569;">Log in at <a href="${process.env.CLIENT_APP_URL || 'https://supplysense.pxxl.click'}" style="color:#2563eb;">${process.env.CLIENT_APP_URL || 'supplysense.pxxl.click'}</a> with your email and the password provided by your administrator.</p>
          </div>
          <div style="background:#f8fafc;padding:20px 32px;text-align:center;font-size:.8rem;color:#94a3b8;border-top:1px solid #e2e8f0;">
            <p>SupplySense Systems &middot; AI-Powered Supply Chain Intelligence</p>
            <p>&copy; ${new Date().getFullYear()} SupplySense Systems. All rights reserved.</p>
          </div>
        </div>
      `;
      sendEmail({ to: email, subject: `Welcome to ${org?.organizationName || 'SupplySense'}`, htmlBody: html }).catch(() => {});
    }

    await AuditLog.create({
      organizationId: req.user.organizationId,
      action: 'User created',
      actionType: 'user_created',
      performedBy: req.user._id,
      performedByModel: 'ClientUser',
      targetId: user._id,
      targetModel: 'ClientUser',
      description: `User ${user.fullName} created with role ${role}`,
      ipAddress: req.ip,
      severity: 'info'
    });

    const safeUser = user.toSafeObject();
    res.status(201).json(safeUser);
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const updateUser = async (req, res) => {
  try {
    const { fullName, phone, role, department, isActive } = req.body;

    const user = await ClientUser.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId
    });

    if (!user) return res.status(404).json({ message: 'User not found.' });

    if (req.user.role !== 'admin' && req.user._id.toString() !== user._id.toString()) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const oldRole = user.role;

    if (fullName) user.fullName = fullName;
    if (phone !== undefined) user.phone = phone;
    if (role && req.user.role === 'admin') user.role = role;
    if (department && req.user.role === 'admin') user.department = department;
    if (isActive !== undefined && req.user.role === 'admin') user.isActive = isActive;

    await user.save();

    // Send email if role changed
    if (role && role !== oldRole && user.email) {
      const html = `
        <h2>Role Updated</h2>
        <p>Hi ${user.fullName},</p>
        <p>Your role has been changed from <strong>${oldRole}</strong> to <strong>${role}</strong>.</p>
      `;
      sendEmail({ to: user.email, subject: 'Role Updated — SupplySense', htmlBody: html }).catch(() => {});
    }

    // Send email if deactivated
    if (isActive === false && user.email) {
      const html = `
        <h2>Account Deactivated</h2>
        <p>Hi ${user.fullName},</p>
        <p>Your account has been deactivated. Contact your administrator for assistance.</p>
      `;
      sendEmail({ to: user.email, subject: 'Account Deactivated — SupplySense', htmlBody: html }).catch(() => {});
    }

    await AuditLog.create({
      organizationId: req.user.organizationId,
      action: 'User updated',
      actionType: 'user_updated',
      performedBy: req.user._id,
      performedByModel: 'ClientUser',
      targetId: user._id,
      targetModel: 'ClientUser',
      description: `User ${user.fullName} updated`,
      ipAddress: req.ip,
      severity: 'info'
    });

    res.json(user.toSafeObject());
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const deleteUser = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can delete users.' });
    }

    const user = await ClientUser.findOneAndUpdate(
      { _id: req.params.id, organizationId: req.user.organizationId },
      { isActive: false },
      { new: true }
    );

    if (!user) return res.status(404).json({ message: 'User not found.' });

    // Send deactivation email
    if (user.email) {
      const html = `
        <h2>Account Deactivated</h2>
        <p>Hi ${user.fullName},</p>
        <p>Your account has been deactivated. Contact your administrator for assistance.</p>
      `;
      sendEmail({ to: user.email, subject: 'Account Deactivated — SupplySense', htmlBody: html }).catch(() => {});
    }

    await AuditLog.create({
      organizationId: req.user.organizationId,
      action: 'User deactivated',
      actionType: 'user_deleted',
      performedBy: req.user._id,
      performedByModel: 'ClientUser',
      targetId: user._id,
      targetModel: 'ClientUser',
      description: `User ${user.fullName} deactivated`,
      ipAddress: req.ip,
      severity: 'info'
    });

    res.json({ message: 'User deactivated.' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

export { getUsers, getUserById, createUser, updateUser, deleteUser };