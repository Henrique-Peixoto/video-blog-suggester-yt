import { serverEnv } from "@/data/serverEnv"
import { drizzle } from "drizzle-orm/neon-serverless"
import { relations } from "./relations"
import { authRelations } from "./schemas/auth"

export const db = drizzle(serverEnv.DATABASE_URL, { relations: { ...relations, ...authRelations } })
