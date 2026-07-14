import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "../src/lib/db";
import { profiles, userRoles, users } from "../src/lib/db/schema";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const fullName = process.env.ADMIN_NAME?.trim() || "Administrator";

if (!email || !password) {
  console.log("ADMIN_EMAIL and ADMIN_PASSWORD are not set; skipping admin seed.");
  process.exit(0);
}

const existing = db.select().from(users).where(eq(users.email, email)).get();

if (existing) {
  db.update(users)
    .set({ role: "admin", updated_at: new Date().toISOString() })
    .where(eq(users.id, existing.id))
    .run();
  db.insert(userRoles)
    .values({ id: randomUUID(), user_id: existing.id, role: "admin" })
    .onConflictDoNothing()
    .run();
  console.log(`Admin role ensured for ${email}`);
  process.exit(0);
}

const id = randomUUID();
db.insert(users)
  .values({
    id,
    email,
    password_hash: await bcrypt.hash(password, 12),
    role: "admin",
  })
  .run();
db.insert(profiles).values({ id, full_name: fullName }).run();
db.insert(userRoles).values({ id: randomUUID(), user_id: id, role: "admin" }).run();

console.log(`Admin account created for ${email}`);
