import { z } from "zod";

export const certificationId = z
  .string()
  .max(100)
  .regex(/^[a-z0-9-]+$/);
