import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['1.1.1.1', '8.8.8.8']);

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import readline from 'readline';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '..', '.env');
dotenv.config({ path: envPath });

if (!process.env.MONGODB_URI) {
  const rootEnv = path.resolve(process.cwd(), '.env');
  dotenv.config({ path: rootEnv });
}

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('\x1b[31m❌ MONGODB_URI not found.\x1b[0m');
  process.exit(1);
}

const dbName = MONGODB_URI.split('/').pop().split('?')[0] || 'unknown';
const isAtlas = MONGODB_URI.includes('mongodb+srv') || MONGODB_URI.includes('atlas');

const adminSchema = new mongoose.Schema({
  fullName: String,
  email: String,
  password: String,
  role: { type: String, enum: ['superadmin', 'moderator'], default: 'moderator' },
  phone: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  loginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date, default: null }
}, { timestamps: true, collection: 'adminusers' });

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (query) => new Promise((resolve) => rl.question(query, resolve));

async function listAdmins(Admin) {
  const admins = await Admin.find({}).select('-__v').lean();
  if (admins.length === 0) {
    console.log('\n\x1b[33m⚠️  No admin users found.\x1b[0m');
    return [];
  }

  console.log('\n\x1b[36m══════════════════════════════════════════════════\x1b[0m');
  console.log(`\x1b[33m  Admin Users (${admins.length})\x1b[0m`);
  console.log('\x1b[36m══════════════════════════════════════════════════\x1b[0m');

  admins.forEach((admin, index) => {
    const roleColor = admin.role === 'superadmin' ? '\x1b[35m' : '\x1b[36m';
    const statusColor = admin.isActive ? '\x1b[32m' : '\x1b[31m';
    const status = admin.isActive ? 'ACTIVE' : 'INACTIVE';
    const locked = admin.lockUntil && new Date(admin.lockUntil) > new Date() ? ' \x1b[31m[LOCKED]\x1b[0m' : '';

    console.log(`\x1b[37m${index + 1}.\x1b[0m ${roleColor}${admin.fullName}\x1b[0m`);
    console.log(`   Email:    ${admin.email}`);
    console.log(`   Role:     ${admin.role}`);
    console.log(`   Status:   ${statusColor}${status}\x1b[0m${locked}`);
    console.log(`   ID:       ${admin._id}`);
    console.log(`   Created:  ${new Date(admin.createdAt).toLocaleString()}`);
    console.log('');
  });
  return admins;
}

async function createAdmin(Admin) {
  console.log('\n\x1b[36m═══════════════════════════════════════\x1b[0m');
  console.log('\x1b[33m  Create Admin User\x1b[0m');
  console.log('\x1b[36m═══════════════════════════════════════\x1b[0m\n');

  const fullName = await question('\x1b[37mFull Name: \x1b[0m');
  if (!fullName) { console.log('\x1b[31m❌ Required.\x1b[0m'); return; }

  const email = await question('\x1b[37mEmail: \x1b[0m');
  if (!email || !email.includes('@')) { console.log('\x1b[31m❌ Valid email required.\x1b[0m'); return; }

  const existing = await Admin.findOne({ email: email.toLowerCase() });
  if (existing) { console.log(`\x1b[31m❌ Email already exists.\x1b[0m`); return; }

  const password = await question('\x1b[37mPassword (min 8 chars): \x1b[0m');
  if (!password || password.length < 8) { console.log('\x1b[31m❌ Min 8 characters.\x1b[0m'); return; }

  const phone = await question('\x1b[37mPhone (optional): \x1b[0m');

  console.log('\n\x1b[37mRole:\x1b[0m');
  console.log('1. Super Admin');
  console.log('2. Moderator');
  const roleChoice = await question('\x1b[37mChoose (1/2): \x1b[0m');
  const role = roleChoice === '1' ? 'superadmin' : 'moderator';

  console.log('\n\x1b[36m🔐 Hashing...\x1b[0m');
  const startTime = Date.now();
  const salt = await bcrypt.genSalt(12);
  const hashedPassword = await bcrypt.hash(password, salt);
  console.log(`\x1b[32m   ✅ Done in ${Date.now() - startTime}ms\x1b[0m`);

  const admin = await Admin.create({ fullName, email: email.toLowerCase(), password: hashedPassword, role, phone: phone || '' });

  console.log('\n\x1b[32m✅ Admin created!\x1b[0m');
  console.log(`   Name:  ${admin.fullName}`);
  console.log(`   Email: ${admin.email}`);
  console.log(`   Role:  ${admin.role}\n`);
}

async function manageAdmin(Admin) {
  const admins = await Admin.find({}).select('fullName email role isActive').lean();
  if (admins.length === 0) {
    console.log('\n\x1b[33m⚠️  No admin users to manage.\x1b[0m');
    return;
  }

  console.log('\n\x1b[36m═══════════════════════════════════════\x1b[0m');
  console.log('\x1b[33m  Manage Admin\x1b[0m');
  console.log('\x1b[36m═══════════════════════════════════════\x1b[0m\n');

  admins.forEach((admin, i) => {
    const status = admin.isActive ? '\x1b[32mACTIVE\x1b[0m' : '\x1b[31mINACTIVE\x1b[0m';
    console.log(`${i + 1}. ${admin.fullName} (${admin.email}) — ${admin.role} — ${status}`);
  });
  console.log(`${admins.length + 1}. Back`);

  const choice = await question('\n\x1b[37mSelect admin: \x1b[0m');
  const index = parseInt(choice) - 1;
  if (isNaN(index) || index < 0 || index >= admins.length) return;

  const selected = admins[index];
  const admin = await Admin.findById(selected._id);

  console.log(`\n\x1b[36mManaging: ${admin.fullName}\x1b[0m`);
  console.log('1. Change Role');
  console.log('2. Toggle Active/Inactive');
  console.log('3. Unlock Account');
  console.log('4. Delete Admin');
  console.log('5. Back');

  const action = await question('\n\x1b[37mChoose: \x1b[0m');

  if (action === '1') {
    const oldRole = admin.role;
    admin.role = oldRole === 'superadmin' ? 'moderator' : 'superadmin';
    await admin.save();
    console.log(`\n\x1b[32m✅ Role: ${oldRole} → ${admin.role}\x1b[0m`);
  } else if (action === '2') {
    admin.isActive = !admin.isActive;
    await admin.save();
    const status = admin.isActive ? '\x1b[32mACTIVE\x1b[0m' : '\x1b[31mINACTIVE\x1b[0m';
    console.log(`\n\x1b[32m✅ Status: ${status}\x1b[0m`);
  } else if (action === '3') {
    admin.lockUntil = null;
    admin.loginAttempts = 0;
    await admin.save();
    console.log('\n\x1b[32m✅ Account unlocked.\x1b[0m');
  } else if (action === '4') {
    const confirm = await question(`\x1b[31mType "DELETE ${admin.fullName}" to confirm: \x1b[0m`);
    if (confirm === `DELETE ${admin.fullName}`) {
      await Admin.findByIdAndDelete(admin._id);
      console.log(`\n\x1b[32m✅ "${admin.fullName}" deleted.\x1b[0m`);
    } else {
      console.log('\n\x1b[33mCancelled.\x1b[0m');
    }
  }
}

async function deleteAdmin(Admin) {
  const admins = await Admin.find({}).select('fullName email role').lean();
  if (admins.length === 0) {
    console.log('\n\x1b[33m⚠️  No admin users to delete.\x1b[0m');
    return;
  }

  console.log('\n\x1b[31m═══════════════════════════════════════\x1b[0m');
  console.log('\x1b[31m  Delete Admin User\x1b[0m');
  console.log('\x1b[31m═══════════════════════════════════════\x1b[0m\n');

  admins.forEach((admin, i) => console.log(`${i + 1}. ${admin.fullName} (${admin.email}) - ${admin.role}`));
  console.log(`${admins.length + 1}. Cancel`);

  const choice = await question('\n\x1b[31mEnter number to DELETE: \x1b[0m');
  const index = parseInt(choice) - 1;
  if (isNaN(index) || index < 0 || index >= admins.length) { console.log('\n\x1b[33mCancelled.\x1b[0m'); return; }

  const selected = admins[index];
  const confirm = await question(`\x1b[31mType "DELETE ${selected.fullName}" to confirm: \x1b[0m`);
  if (confirm !== `DELETE ${selected.fullName}`) { console.log('\n\x1b[33mCancelled.\x1b[0m'); return; }

  await Admin.findByIdAndDelete(selected._id);
  console.log(`\n\x1b[32m✅ "${selected.fullName}" permanently deleted.\x1b[0m\n`);
}

async function listCollections(conn) {
  const collections = await conn.connection.db.listCollections().toArray();
  const names = collections.map(c => c.name);

  if (names.length === 0) {
    console.log('\n\x1b[33m⚠️  No collections found.\x1b[0m');
    return;
  }

  console.log('\n\x1b[36m═══════════════════════════════════════\x1b[0m');
  console.log(`\x1b[33m  Collections (${names.length})\x1b[0m`);
  console.log('\x1b[36m═══════════════════════════════════════\x1b[0m\n');

  for (const name of names) {
    const count = await conn.connection.db.collection(name).countDocuments();
    console.log(`   ${name} (${count} documents)`);
  }
  console.log('');
}

async function dropCollection(conn) {
  const collections = await conn.connection.db.listCollections().toArray();
  const names = collections.map(c => c.name);

  if (names.length === 0) { console.log('\n\x1b[33m⚠️  No collections.\x1b[0m\n'); return; }

  console.log('\n\x1b[31m═══════════════════════════════════════\x1b[0m');
  console.log(`\x1b[31m  Drop Collection\x1b[0m`);
  console.log('\x1b[31m═══════════════════════════════════════\x1b[0m\n');

  names.forEach((name, i) => console.log(`${i + 1}. ${name}`));
  console.log(`${names.length + 1}. Cancel`);

  const choice = await question('\n\x1b[37mSelect: \x1b[0m');
  const index = parseInt(choice) - 1;
  if (isNaN(index) || index < 0 || index >= names.length) { console.log('\n\x1b[33mCancelled.\x1b[0m\n'); return; }

  const selected = names[index];
  const confirm = await question(`\x1b[31mType "DROP ${selected}" to confirm: \x1b[0m`);
  if (confirm !== `DROP ${selected}`) { console.log('\n\x1b[33mCancelled.\x1b[0m\n'); return; }

  await conn.connection.db.dropCollection(selected);
  console.log(`\x1b[32m✅ "${selected}" dropped.\x1b[0m\n`);
}

async function dropEntireDB(conn) {
  console.log('\n\x1b[31m══════════════════════════════════════════════════\x1b[0m');
  console.log('\x1b[31m  🚨 DROP ENTIRE DATABASE\x1b[0m');
  console.log('\x1b[31m══════════════════════════════════════════════════\x1b[0m');
  console.log(`\x1b[33m  Database: ${dbName}\x1b[0m`);
  console.log(`\x1b[33m  Host:     ${isAtlas ? 'MongoDB Atlas' : 'MongoDB Local'}\x1b[0m`);
  console.log('\x1b[31m  This permanently deletes ALL data!\x1b[0m\n');

  const confirm = await question(`\x1b[31mType "DROP ${dbName}" to confirm: \x1b[0m`);
  if (confirm !== `DROP ${dbName}`) { console.log('\n\x1b[33mCancelled.\x1b[0m\n'); return; }

  console.log('\n\x1b[33m🗑️  Dropping...\x1b[0m');
  await conn.connection.db.dropDatabase();
  console.log(`\x1b[32m✅ Database "${dbName}" dropped.\x1b[0m\n`);
}

async function showMenu(Admin, conn) {
  while (true) {
    console.log('\n\x1b[36m═══════════════════════════════════════\x1b[0m');
    console.log('\x1b[33m  SupplySense Admin Manager\x1b[0m');
    console.log('\x1b[36m═══════════════════════════════════════\x1b[0m');
    console.log(`\x1b[37m  DB: ${dbName} (${isAtlas ? 'Atlas' : 'Local'})\x1b[0m\n`);
    console.log('1.  List Admins');
    console.log('2.  Create Admin');
    console.log('3.  Manage Admin (Role, Active, Unlock, Delete)');
    console.log('4.  Delete Admin');
    console.log('5.  List Collections');
    console.log('6.  Drop Collection');
    console.log('7.  Drop Entire Database');
    console.log('8.  Exit');

    const choice = await question('\n\x1b[37mChoose: \x1b[0m');
    if (choice === '1') await listAdmins(Admin);
    else if (choice === '2') await createAdmin(Admin);
    else if (choice === '3') await manageAdmin(Admin);
    else if (choice === '4') await deleteAdmin(Admin);
    else if (choice === '5') await listCollections(conn);
    else if (choice === '6') await dropCollection(conn);
    else if (choice === '7') await dropEntireDB(conn);
    else if (choice === '8') break;
    else console.log('\x1b[31mInvalid option.\x1b[0m');
  }
}

async function main() {
  console.log('\n\x1b[36m🔌 Connecting...\x1b[0m');
  const conn = await mongoose.connect(MONGODB_URI);
  console.log(`\x1b[32m✅ Connected — ${isAtlas ? 'Atlas' : 'Local'} | ${dbName}\x1b[0m`);

  const Admin = mongoose.model('AdminUser', adminSchema);
  await showMenu(Admin, conn);

  await mongoose.disconnect();
  console.log('\n\x1b[36m👋 Done.\x1b[0m\n');
  rl.close();
}

main().catch(err => { console.error('\x1b[31m❌ Error:\x1b[0m', err.message); process.exit(1); });