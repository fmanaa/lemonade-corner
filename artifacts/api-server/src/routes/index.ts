import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import charitiesRouter from "./charities";
import kidsRouter from "./kids";
import standsRouter from "./stands";
import productsRouter from "./products";
import cartRouter from "./cart";
import ordersRouter from "./orders";
import marketplaceRouter from "./marketplace";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(charitiesRouter);
router.use(kidsRouter);
router.use(standsRouter);
router.use(productsRouter);
router.use(cartRouter);
router.use(ordersRouter);
router.use(marketplaceRouter);

export default router;
