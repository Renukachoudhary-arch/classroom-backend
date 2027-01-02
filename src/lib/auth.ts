import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { db } from "../db/index.js";
import { account, roleEnum, session, user, verification } from "../db/schema/auth.js";

const frontendUrl = process.env.FRONTEND_URL;
const frontend = frontendUrl && URL.canParse(frontendUrl) ? new URL(frontendUrl) : undefined;

if (
  !frontend ||
  (frontend.protocol !== "http:" && frontend.protocol !== "https:") ||
  frontend.username ||
  frontend.password ||
  frontend.pathname !== "/" ||
  frontend.search ||
  frontend.hash
) {
  throw new Error("FRONTEND_URL must be an HTTP(S) origin, such as http://localhost:5173");
}

export const frontendOrigin = frontend.origin;

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { account, session, user, verification },
  }),
  trustedOrigins: [frontendOrigin],
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      role: {
        type: roleEnum.enumValues,
        defaultValue: "student",
        input: false,
      },
      imageCldPubId: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },
});
