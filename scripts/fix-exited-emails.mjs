/**
 * One-time migration script:
 * Finds all exited users whose email hasn't been suffixed yet,
 * and renames their email to <original>_exited_<timestamp>
 * so the original email becomes available for new employees.
 *
 * Usage: node scripts/fix-exited-emails.mjs
 */

import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
    console.error('❌  MONGODB_URI not found in .env');
    process.exit(1);
}

await mongoose.connect(MONGODB_URI);
console.log('✅  Connected to MongoDB');

const db = mongoose.connection.db;
const users = db.collection('users');

// Find all exited users whose email does NOT already have the _exited_ suffix
const exitedUsers = await users
    .find({ isExited: true, email: { $not: /_exited_/ } })
    .toArray();

console.log(`Found ${exitedUsers.length} exited user(s) with original emails to fix.`);

for (const user of exitedUsers) {
    const newEmail = `${user.email}_exited_${Date.now()}`;
    await users.updateOne(
        { _id: user._id },
        { $set: { email: newEmail } }
    );
    console.log(`  ✔ Updated: ${user.email}  →  ${newEmail}`);
}

console.log('\n🎉  Migration complete. Exited users\' emails have been freed up.');
await mongoose.disconnect();
