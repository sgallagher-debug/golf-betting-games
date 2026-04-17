import { Router, type IRouter } from "express";
import healthRouter from "./health";
import playersRouter from "./players";
import coursesRouter from "./courses";
import roundsRouter from "./rounds";
import gamesRouter from "./games";
import scoresRouter from "./scores";
import eventsRouter from "./events";
import settlementsRouter from "./settlements";

const router: IRouter = Router();

router.use(healthRouter);
router.use(playersRouter);
router.use(coursesRouter);
router.use(roundsRouter);
router.use(gamesRouter);
router.use(scoresRouter);
router.use(eventsRouter);
router.use(settlementsRouter);

export default router;
