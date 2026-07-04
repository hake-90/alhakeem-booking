import { pgTable, serial, text, integer, timestamp, decimal, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const servicesTable = pgTable("services", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  nameAr: text("name_ar").notNull(),
  duration: integer("duration").notNull(), // minutes
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  description: text("description").notNull().default(""),
  descriptionAr: text("description_ar").notNull().default(""),
  icon: text("icon"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const bookingsTable = pgTable("bookings", {
  id: serial("id").primaryKey(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  serviceId: integer("service_id").notNull().references(() => servicesTable.id),
  date: text("date").notNull(), // YYYY-MM-DD
  timeSlot: text("time_slot").notNull(), // HH:MM
  status: text("status").notNull().default("pending"), // pending | confirmed | cancelled | completed
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  uniqueIndex("bookings_service_date_time_unique").on(t.serviceId, t.date, t.timeSlot),
]);

export const insertServiceSchema = createInsertSchema(servicesTable).omit({ id: true });
export const insertBookingSchema = createInsertSchema(bookingsTable).omit({ id: true, createdAt: true });

export type InsertService = z.infer<typeof insertServiceSchema>;
export type Service = typeof servicesTable.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookingsTable.$inferSelect;
