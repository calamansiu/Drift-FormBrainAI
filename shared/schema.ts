import { pgTable, text, serial, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { relations } from "drizzle-orm";

export const userData = pgTable("user_data", {
  id: serial("id").primaryKey(),
  fullName: text("full_name"),
  email: text("email"),
  phone: text("phone"),
  address: text("address"),
  city: text("city"),
  state: text("state"),
  zip: text("zip"),
  country: text("country"),
  company: text("company"),
  jobTitle: text("job_title"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const qaPairs = pgTable("qa_pairs", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserDataSchema = createInsertSchema(userData).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertQaPairSchema = createInsertSchema(qaPairs).omit({
  id: true,
  createdAt: true,
});

export type UserData = typeof userData.$inferSelect;
export type InsertUserData = typeof userData.$inferInsert;
export type QaPair = typeof qaPairs.$inferSelect;
export type InsertQaPair = typeof qaPairs.$inferInsert;
