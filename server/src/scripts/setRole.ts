import { connectDatabase, disconnectDatabase } from '../config/database.ts';
import { env } from '../config/env.ts';
import { ROLES, type Role } from '../config/permissions.ts';
import { User } from '../models/User.ts';
import { normalizePhone } from '../validators/authValidators.ts';

/** Usage: npm run set-role -- <mobile number> [role]. The person must already have registered. */
async function main() {
  const [phoneArg = '', role = ROLES.SUPER_ADMIN] = process.argv.slice(2);
  const phone = normalizePhone(phoneArg);
  if (!phone || !Object.values(ROLES).includes(role as Role)) {
    throw new Error(`Usage: npm run set-role -- <mobile number> [${Object.values(ROLES).join(' | ')}]`);
  }
  if (!env.MONGODB_URI) throw new Error('MONGODB_URI is not set in .env.');

  await connectDatabase();
  const user = await User.findOneAndUpdate({ phone }, { role }, { returnDocument: 'after' });
  if (!user) throw new Error(`No account uses ${phone}. Register on the website first, then run this again.`);
  console.log(`Done: ${user.fullName} (${phone}) is now ${role}.`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase());
