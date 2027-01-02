import express from "express";
import { eq, ilike, or, and, desc, sql, getTableColumns } from "drizzle-orm";

import { db } from "../db/index.js";
import { user } from "../db/schema/index.js";

const router = express.Router();
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_PAGE = 10_000;
const MAX_LIMIT = 100;

const getQueryString = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

const parsePositiveInteger = (value: unknown, fallback: number) => {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

// Get all users with optional search, role filter, and pagination
router.get("/", async (req, res) => {
  try {
    const { page, limit } = req.query;
    const search = getQueryString(req.query.search);
    const role = getQueryString(req.query.role);
    const currentPage = parsePositiveInteger(page, DEFAULT_PAGE);
    const limitPerPage = parsePositiveInteger(limit, DEFAULT_LIMIT);

    if (
      currentPage === null ||
      limitPerPage === null ||
      currentPage > MAX_PAGE ||
      limitPerPage > MAX_LIMIT
    ) {
      res.status(400).json({ error: "Invalid pagination values" });
      return;
    }

    const offset = (currentPage - 1) * limitPerPage;
    if (!Number.isSafeInteger(offset)) {
      res.status(400).json({ error: "Invalid pagination values" });
      return;
    }

    const filterConditions = [];

    if (search) {
      filterConditions.push(
        or(
          ilike(user.name, `%${search}%`),
          ilike(user.email, `%${search}%`)
        )
      );
    }

    if (role) {
      filterConditions.push(
        eq(user.role, role as "student" | "teacher" | "admin")
      );
    }

    const whereClause =
      filterConditions.length > 0 ? and(...filterConditions) : undefined;

    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(user)
      .where(whereClause);

    const totalCount = Number(countResult[0]?.count ?? 0);

    const usersList = await db
      .select({
        ...getTableColumns(user),
      })
      .from(user)
      .where(whereClause)
      .orderBy(desc(user.createdAt))
      .limit(limitPerPage)
      .offset(offset);

    res.status(200).json({
      data: usersList,
      pagination: {
        page: currentPage,
        limit: limitPerPage,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limitPerPage),
      },
    });
  } catch (error) {
    console.error("GET /users error:", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

export default router;
