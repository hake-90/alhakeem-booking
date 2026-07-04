import { type Request, type Response, type NextFunction } from "express";

const ADMIN_KEY = process.env.ADMIN_KEY;

/**
 * Simple API-key guard for admin-only routes.
 * Pass the key as the "x-admin-key" request header.
 * If ADMIN_KEY env var is not set, admin routes are blocked for safety.
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!ADMIN_KEY) {
    res.status(503).json({ error: "Admin access is not configured" });
    return;
  }
  const provided = req.headers["x-admin-key"];
  if (!provided || provided !== ADMIN_KEY) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}
