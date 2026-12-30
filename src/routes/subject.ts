import express from "express";
import { and, desc, eq, getTableColumns, ilike, or, sql } from "drizzle-orm";

import { db } from "../db/index.js";
import { departments, subjects } from "../db/schema/app.js";

const router = express.Router();

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
const MAX_PAGE = 10_000;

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
  if (!Number.isInteger(parsed) || parsed < 1) {
    return null;
  }

  return parsed;
};

router.get("/", async (req, res) => {
  try {
    const search = getQueryString(req.query.search);
    const department = getQueryString(req.query.department);
    const currentPage = parsePositiveInteger(req.query.page, DEFAULT_PAGE);
    const limitPerPage = parsePositiveInteger(req.query.limit, DEFAULT_LIMIT);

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
          ilike(subjects.code, `%${search}%`),
        ),
      );
    }

    if (department) {
      filterConditions.push(ilike(departments.name, `%${department}%`));
    }

    const whereClause =
      filterConditions.length > 0 ? and(...filterConditions) : undefined;

    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(subjects)
      .leftJoin(departments, eq(subjects.departmentId, departments.id))
      .where(whereClause);

    const totalCount = Number(countResult[0]?.count ?? 0);

    const subjectsList = await db
      .select({
        ...getTableColumns(subjects),
        department: getTableColumns(departments),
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
    console.error("Error fetching subjects:", error);
    res.status(500).json({ error: "Failed to fetch subjects" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const subjectId = parsePositiveInteger(req.params.id, 0);

    if (subjectId === null || subjectId < 1) {
      res.status(400).json({ error: "Invalid subject id" });
      return;
    }

    const [subject] = await db
      .select({
        ...getTableColumns(subjects),
        department: getTableColumns(departments),
      })
      .from(subjects)
      .leftJoin(departments, eq(subjects.departmentId, departments.id))
      .where(eq(subjects.id, subjectId))
      .limit(1);

    if (!subject) {
      res.status(404).json({ error: "Subject not found" });
      return;
    }

    res.status(200).json({ data: subject });
  } catch (error) {
    console.error("Error fetching subject:", error);
    res.status(500).json({ error: "Failed to fetch subject" });
  }
});

export default router;
