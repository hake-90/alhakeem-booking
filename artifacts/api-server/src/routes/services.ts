import { Router } from "express";
import { db } from "@workspace/db";
import { servicesTable } from "@workspace/db";
import { asc } from "drizzle-orm";

const router = Router();

// GET /api/services
router.get("/", async (req, res) => {
  const services = await db
    .select()
    .from(servicesTable)
    .orderBy(asc(servicesTable.sortOrder));
  res.json(
    services.map((s) => ({
      id: s.id,
      name: s.name,
      nameAr: s.nameAr,
      duration: s.duration,
      price: Number(s.price),
      description: s.description,
      descriptionAr: s.descriptionAr,
      icon: s.icon,
    }))
  );
});

export default router;
