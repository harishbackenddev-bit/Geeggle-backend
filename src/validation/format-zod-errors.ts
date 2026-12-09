import { ZodError } from "zod";

export const formatZodErrors = (error: ZodError) =>
  error.errors.map((e) => `${e.path.join(".") || "field"}: ${e.message}`).join(", ");
