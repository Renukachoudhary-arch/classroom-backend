import express from "express";
import { eq, ilike, or, and, desc, sql, getTableColumns } from "drizzle-orm";

import { db } from "../db/index.js";
import { departments, subjects } from "../db/schema/index.js";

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

// Get all subjects with optional search, department filter, and pagination
router.get("/", async (req, res) => {
  try {
    const { page, limit } = req.query;
    const search = getQueryString(req.query.search);
    const department = getQueryString(req.query.department);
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
          ilike(subjects.name, `%${search}%`),
          ilike(subjects.code, `%${search}%`)
        )
      );
    }

    if (department) {
      filterConditions.push(ilike(departments.name, `%${department}%`));
    }

    const whereClause =
      filterConditions.length > 0 ? and(...filterConditions) : undefined;

    // Count query MUST include the join
    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(subjects)
      .leftJoin(departments, eq(subjects.departmentId, departments.id))
      .where(whereClause);

    const totalCount = Number(countResult[0]?.count ?? 0);

    // Data query
    const subjectsList = await db
      .select({
        ...getTableColumns(subjects),
        department: {
          ...getTableColumns(departments),
        },
      })
      .from(subjects)
      .leftJoin(departments, eq(subjects.departmentId, departments.id))
      .where(whereClause)
      .orderBy(desc(subjects.createdAt), desc(subjects.id))
      .limit(limitPerPage)
      .offset(offset);

    res.status(200).json({
      data: subjectsList,
      pagination: {
        page: currentPage,
        limit: limitPerPage,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limitPerPage),
      },
    });
  } catch (error) {
    console.error("GET /subjects error:", error);
    res.status(500).json({ error: "Failed to fetch subjects" });
  }
});

export default router;
