import { Request, Response } from "express";
import { respond } from "../../utils";
import * as s from "../../services/website/website";

export const categories = (_req: Request, res: Response) => respond(res, () => s.categoriesService());
export const platformStats = (_req: Request, res: Response) => respond(res, () => s.platformStatsService());
export const contact = (req: Request, res: Response) => respond(res, () => s.contactService(req.body, req.currentUser));
export const faqs = (req: Request, res: Response) => respond(res, () => s.faqsService(req.query));
