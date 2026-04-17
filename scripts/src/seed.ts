import { db, playersTable, coursesTable, courseHolesTable, roundsTable, roundPlayersTable, gamesTable } from "@workspace/db";

async function seed() {
  const existingPlayers = await db.select().from(playersTable);
  if (existingPlayers.length === 0) {
    await db.insert(playersTable).values([
      { name: "Sean Mitchell", handicapIndex: 8.4, paymentHandle: "@sean-mitchell" },
      { name: "Jack Torres", handicapIndex: 14.2, paymentHandle: "@jack-torres" },
      { name: "Abby Chen", handicapIndex: 11.0, paymentHandle: "@abby-chen" },
      { name: "Justin Park", handicapIndex: 18.6 },
    ]);
    console.log("Seeded players");
  }

  const existingCourses = await db.select().from(coursesTable);
  let courseId: number;
  if (existingCourses.length === 0) {
    const [course] = await db.insert(coursesTable).values({ name: "Pebble Links Golf Club", city: "Carmel", state: "CA", totalPar: 72 }).returning();
    courseId = course.id;
    await db.insert(courseHolesTable).values([
      { courseId, holeNumber: 1, par: 4, handicapRank: 7, yardage: 380 },
      { courseId, holeNumber: 2, par: 5, handicapRank: 11, yardage: 502 },
      { courseId, holeNumber: 3, par: 3, handicapRank: 15, yardage: 165 },
      { courseId, holeNumber: 4, par: 4, handicapRank: 1, yardage: 435 },
      { courseId, holeNumber: 5, par: 4, handicapRank: 9, yardage: 390 },
      { courseId, holeNumber: 6, par: 3, handicapRank: 17, yardage: 140 },
      { courseId, holeNumber: 7, par: 5, handicapRank: 5, yardage: 520 },
      { courseId, holeNumber: 8, par: 4, handicapRank: 13, yardage: 365 },
      { courseId, holeNumber: 9, par: 4, handicapRank: 3, yardage: 420 },
      { courseId, holeNumber: 10, par: 4, handicapRank: 8, yardage: 395 },
      { courseId, holeNumber: 11, par: 5, handicapRank: 12, yardage: 510 },
      { courseId, holeNumber: 12, par: 3, handicapRank: 16, yardage: 155 },
      { courseId, holeNumber: 13, par: 4, handicapRank: 2, yardage: 440 },
      { courseId, holeNumber: 14, par: 4, handicapRank: 10, yardage: 375 },
      { courseId, holeNumber: 15, par: 3, handicapRank: 18, yardage: 130 },
      { courseId, holeNumber: 16, par: 5, handicapRank: 6, yardage: 530 },
      { courseId, holeNumber: 17, par: 4, handicapRank: 14, yardage: 360 },
      { courseId, holeNumber: 18, par: 4, handicapRank: 4, yardage: 415 },
    ]);

    const [course2] = await db.insert(coursesTable).values({ name: "Emerald Fairways CC", city: "Austin", state: "TX", totalPar: 71 }).returning();
    await db.insert(courseHolesTable).values([
      { courseId: course2.id, holeNumber: 1, par: 4, handicapRank: 5, yardage: 390 },
      { courseId: course2.id, holeNumber: 2, par: 4, handicapRank: 9, yardage: 375 },
      { courseId: course2.id, holeNumber: 3, par: 5, handicapRank: 13, yardage: 505 },
      { courseId: course2.id, holeNumber: 4, par: 3, handicapRank: 17, yardage: 160 },
      { courseId: course2.id, holeNumber: 5, par: 4, handicapRank: 1, yardage: 445 },
      { courseId: course2.id, holeNumber: 6, par: 4, handicapRank: 7, yardage: 385 },
      { courseId: course2.id, holeNumber: 7, par: 3, handicapRank: 15, yardage: 170 },
      { courseId: course2.id, holeNumber: 8, par: 5, handicapRank: 3, yardage: 535 },
      { courseId: course2.id, holeNumber: 9, par: 4, handicapRank: 11, yardage: 370 },
      { courseId: course2.id, holeNumber: 10, par: 4, handicapRank: 6, yardage: 400 },
      { courseId: course2.id, holeNumber: 11, par: 5, handicapRank: 10, yardage: 515 },
      { courseId: course2.id, holeNumber: 12, par: 4, handicapRank: 2, yardage: 430 },
      { courseId: course2.id, holeNumber: 13, par: 3, handicapRank: 18, yardage: 145 },
      { courseId: course2.id, holeNumber: 14, par: 4, handicapRank: 14, yardage: 360 },
      { courseId: course2.id, holeNumber: 15, par: 4, handicapRank: 4, yardage: 410 },
      { courseId: course2.id, holeNumber: 16, par: 3, handicapRank: 16, yardage: 150 },
      { courseId: course2.id, holeNumber: 17, par: 5, handicapRank: 8, yardage: 525 },
      { courseId: course2.id, holeNumber: 18, par: 4, handicapRank: 12, yardage: 380 },
    ]);
    console.log("Seeded courses and holes");
  } else {
    courseId = existingCourses[0].id;
  }

  const existingRounds = await db.select().from(roundsTable);
  if (existingRounds.length === 0) {
    const players = await db.select().from(playersTable);
    const [round] = await db.insert(roundsTable).values({
      courseId,
      date: "2026-04-10",
      holeCount: 18,
      status: "complete",
      currentHole: 18,
    }).returning();
    await db.insert(roundPlayersTable).values([
      { roundId: round.id, playerId: players[0].id, playingHandicap: 9 },
      { roundId: round.id, playerId: players[1].id, playingHandicap: 14 },
      { roundId: round.id, playerId: players[2].id, playingHandicap: 11 },
      { roundId: round.id, playerId: players[3].id, playingHandicap: 18 },
    ]);
    await db.insert(gamesTable).values([
      { roundId: round.id, gameType: "nassau", stakeAmount: 10, scoringMode: "net", settings: { pressAllowed: true, autoPress: false, tiePushes: false, frontStake: 10, backStake: 10, overallStake: 10 } },
      { roundId: round.id, gameType: "skins", stakeAmount: 2, scoringMode: "gross", settings: { tiesCarryOver: true, birdieRequired: false } },
      { roundId: round.id, gameType: "dots", stakeAmount: 1, scoringMode: "gross", settings: { dotValue: 2, enabledDots: ["birdie", "eagle", "sandy", "greenie", "snake"] } },
    ]);
    console.log("Seeded sample completed round");
  }

  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
