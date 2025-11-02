import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  SQLITE_DB_PATH: z.string().min(1).optional(),
  CORS_ORIGIN: z.string().min(1).optional(),
});

export const env = envSchema.parse(process.env);

export type Env = typeof env;

