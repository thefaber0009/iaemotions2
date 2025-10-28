import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  serial,
  integer,
  boolean,
  doublePrecision,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid", { length: 191 }).primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire", { mode: "date" }).notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").default("student").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

// Students table with additional data
export const students = pgTable("students", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  age: integer("age").notNull(),
  grade: varchar("grade").notNull(),
  institution: varchar("institution").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

// Emotion records table
export const emotionRecords = pgTable("emotion_records", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  emotion: varchar("emotion").notNull(),
  confidence: doublePrecision("confidence").notNull(),
  timestamp: timestamp("timestamp", { mode: "date" }).notNull().defaultNow(),
});

// Alerts table for admin notifications
export const alerts = pgTable("alerts", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  type: varchar("type").notNull(),
  message: text("message").notNull(),
  emotionPattern: jsonb("emotion_pattern"),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

// Define relations
export const usersRelations = relations(users, ({ one }) => ({
  student: one(students, {
    fields: [users.id],
    references: [students.userId],
  }),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  user: one(users, {
    fields: [students.userId],
    references: [users.id],
  }),
  emotionRecords: many(emotionRecords),
  alerts: many(alerts),
}));

export const emotionRecordsRelations = relations(emotionRecords, ({ one }) => ({
  student: one(students, {
    fields: [emotionRecords.studentId],
    references: [students.id],
  }),
}));

export const alertsRelations = relations(alerts, ({ one }) => ({
  student: one(students, {
    fields: [alerts.studentId],
    references: [students.id],
  }),
}));

// Zod schemas
export const insertStudentSchema = createInsertSchema(students).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEmotionRecordSchema = createInsertSchema(emotionRecords).omit({
  id: true,
  timestamp: true,
});

export const insertAlertSchema = createInsertSchema(alerts).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Student = typeof students.$inferSelect;
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type EmotionRecord = typeof emotionRecords.$inferSelect;
export type InsertEmotionRecord = z.infer<typeof insertEmotionRecordSchema>;
export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = z.infer<typeof insertAlertSchema>;

// Student with user data
export type StudentWithUser = Student & {
  user: User;
  emotionRecords?: EmotionRecord[];
  alerts?: Alert[];
};
