import { Router } from "express";
import { db, coursesTable, courseHolesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateCourseBody, GetCourseParams } from "@workspace/api-zod";

const router = Router();

router.get("/courses", async (req, res) => {
  const courses = await db.select().from(coursesTable).orderBy(coursesTable.name);
  res.json(courses.map((c) => ({ ...c, createdAt: c.createdAt.toISOString(), city: c.city ?? null, state: c.state ?? null })));
});

router.post("/courses", async (req, res) => {
  const body = CreateCourseBody.parse(req.body);
  const totalPar = body.holes.reduce((sum, h) => sum + h.par, 0);
  const [course] = await db.insert(coursesTable).values({ name: body.name, city: body.city ?? null, state: body.state ?? null, totalPar }).returning();
  if (body.holes.length > 0) {
    await db.insert(courseHolesTable).values(body.holes.map((h) => ({ courseId: course.id, holeNumber: h.holeNumber, par: h.par, handicapRank: h.handicapRank, yardage: h.yardage ?? null })));
  }
  res.status(201).json({ ...course, createdAt: course.createdAt.toISOString() });
});

router.get("/courses/:id", async (req, res) => {
  const { id } = GetCourseParams.parse({ id: Number(req.params.id) });
  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, id));
  if (!course) {
    res.status(404).json({ error: "Course not found" });
    return;
  }
  const holes = await db.select().from(courseHolesTable).where(eq(courseHolesTable.courseId, id)).orderBy(courseHolesTable.holeNumber);
  res.json({ ...course, createdAt: course.createdAt.toISOString(), city: course.city ?? null, state: course.state ?? null, holes });
});

export default router;
