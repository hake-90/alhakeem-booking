import { Router } from "express";
import { db } from "@workspace/db";
import { bookingsTable, servicesTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  CreateBookingBody,
  ListBookingsQueryParams,
  GetAvailableSlotsQueryParams,
} from "@workspace/api-zod";
import { requireAdmin } from "../middlewares/adminAuth";

const router = Router();

const VALID_STATUSES = ["pending", "confirmed", "cancelled", "completed"] as const;

// Working hours: 9:00 AM - 9:00 PM, every 30 min
const WORK_START = 9;
const WORK_END = 21;
const SLOT_INTERVAL = 30; // minutes

function generateAllSlots(): string[] {
  const slots: string[] = [];
  for (let h = WORK_START; h < WORK_END; h++) {
    for (let m = 0; m < 60; m += SLOT_INTERVAL) {
      slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    }
  }
  return slots;
}

// GET /api/bookings/stats  (admin only)
router.get("/stats", requireAdmin, async (req, res) => {
  const today = new Date().toISOString().split("T")[0];

  const [todayBookings, allBookings, serviceStats] = await Promise.all([
    db.select().from(bookingsTable).where(eq(bookingsTable.date, today)),
    db.select({ count: sql<number>`cast(count(*) as int)` }).from(bookingsTable),
    db
      .select({
        serviceId: bookingsTable.serviceId,
        serviceNameAr: servicesTable.nameAr,
        count: sql<number>`cast(count(*) as int)`,
      })
      .from(bookingsTable)
      .leftJoin(servicesTable, eq(bookingsTable.serviceId, servicesTable.id))
      .groupBy(bookingsTable.serviceId, servicesTable.nameAr),
  ]);

  const todayConfirmed = todayBookings.filter((b) => b.status === "confirmed").length;
  const todayPending = todayBookings.filter((b) => b.status === "pending").length;

  res.json({
    todayTotal: todayBookings.length,
    todayConfirmed,
    todayPending,
    totalAllTime: allBookings[0]?.count ?? 0,
    byService: serviceStats.map((s) => ({
      serviceId: s.serviceId,
      serviceNameAr: s.serviceNameAr ?? "",
      count: s.count,
    })),
  });
});

// GET /api/bookings/slots
router.get("/slots", async (req, res) => {
  const parsed = GetAvailableSlotsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "date and serviceId are required" });
    return;
  }
  const { date, serviceId } = parsed.data;

  const takenBookings = await db
    .select({ timeSlot: bookingsTable.timeSlot })
    .from(bookingsTable)
    .where(
      and(
        eq(bookingsTable.date, date),
        eq(bookingsTable.serviceId, Number(serviceId))
      )
    );

  const takenSlots = new Set(takenBookings.map((b) => b.timeSlot));
  const allSlots = generateAllSlots();

  res.json(
    allSlots.map((time) => ({
      time,
      available: !takenSlots.has(time),
    }))
  );
});

// GET /api/bookings  (admin only)
router.get("/", requireAdmin, async (req, res) => {
  const parsed = ListBookingsQueryParams.safeParse(req.query);
  const filters = parsed.success ? parsed.data : {};

  let query = db
    .select({
      id: bookingsTable.id,
      customerName: bookingsTable.customerName,
      customerPhone: bookingsTable.customerPhone,
      serviceId: bookingsTable.serviceId,
      serviceName: servicesTable.name,
      serviceNameAr: servicesTable.nameAr,
      date: bookingsTable.date,
      timeSlot: bookingsTable.timeSlot,
      status: bookingsTable.status,
      notes: bookingsTable.notes,
      createdAt: bookingsTable.createdAt,
    })
    .from(bookingsTable)
    .leftJoin(servicesTable, eq(bookingsTable.serviceId, servicesTable.id))
    .$dynamic();

  const conditions = [];
  if (filters.date) conditions.push(eq(bookingsTable.date, filters.date));
  if (filters.serviceId) conditions.push(eq(bookingsTable.serviceId, Number(filters.serviceId)));
  if (filters.status) conditions.push(eq(bookingsTable.status, filters.status));

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const bookings = await query.orderBy(bookingsTable.date, bookingsTable.timeSlot);

  res.json(
    bookings.map((b) => ({
      ...b,
      serviceName: b.serviceName ?? "",
      serviceNameAr: b.serviceNameAr ?? "",
      createdAt: b.createdAt?.toISOString() ?? new Date().toISOString(),
    }))
  );
});

// POST /api/bookings
router.post("/", async (req, res) => {
  const parsed = CreateBookingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid booking data" });
    return;
  }
  const { customerName, customerPhone, serviceId, date, timeSlot, notes } = parsed.data;

  // Check slot availability
  const existing = await db
    .select()
    .from(bookingsTable)
    .where(
      and(
        eq(bookingsTable.serviceId, serviceId),
        eq(bookingsTable.date, date),
        eq(bookingsTable.timeSlot, timeSlot)
      )
    );

  if (existing.length > 0) {
    res.status(409).json({ error: "هذا الموعد محجوز مسبقاً، الرجاء اختيار موعد آخر" });
    return;
  }

  const [booking] = await db
    .insert(bookingsTable)
    .values({ customerName, customerPhone, serviceId, date, timeSlot, notes, status: "pending" })
    .returning();

  const service = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.id, serviceId))
    .then((rows) => rows[0]);

  res.status(201).json({
    ...booking,
    serviceName: service?.name ?? "",
    serviceNameAr: service?.nameAr ?? "",
    createdAt: booking.createdAt.toISOString(),
  });
});

// GET /api/bookings/:id  (admin only)
router.get("/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [booking] = await db
    .select({
      id: bookingsTable.id,
      customerName: bookingsTable.customerName,
      customerPhone: bookingsTable.customerPhone,
      serviceId: bookingsTable.serviceId,
      serviceName: servicesTable.name,
      serviceNameAr: servicesTable.nameAr,
      date: bookingsTable.date,
      timeSlot: bookingsTable.timeSlot,
      status: bookingsTable.status,
      notes: bookingsTable.notes,
      createdAt: bookingsTable.createdAt,
    })
    .from(bookingsTable)
    .leftJoin(servicesTable, eq(bookingsTable.serviceId, servicesTable.id))
    .where(eq(bookingsTable.id, id));

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  res.json({
    ...booking,
    serviceName: booking.serviceName ?? "",
    serviceNameAr: booking.serviceNameAr ?? "",
    createdAt: booking.createdAt?.toISOString() ?? new Date().toISOString(),
  });
});

// PATCH /api/bookings/:id  (admin only)
router.patch("/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const { status } = req.body ?? {};
  if (!status || !VALID_STATUSES.includes(status)) {
    res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}` });
    return;
  }

  const [updated] = await db
    .update(bookingsTable)
    .set({ status })
    .where(eq(bookingsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const service = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.id, updated.serviceId))
    .then((rows) => rows[0]);

  res.json({
    ...updated,
    serviceName: service?.name ?? "",
    serviceNameAr: service?.nameAr ?? "",
    createdAt: updated.createdAt.toISOString(),
  });
});

// DELETE /api/bookings/:id  (admin only)
router.delete("/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [deleted] = await db
    .delete(bookingsTable)
    .where(eq(bookingsTable.id, id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  res.status(204).send();
});

export default router;
