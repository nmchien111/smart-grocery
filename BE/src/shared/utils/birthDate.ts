import { z } from "zod";

export const BirthDateSchema = z.iso
  .date()
  .refine((value) => value >= "1900-01-01" && value <= new Date().toISOString().slice(0, 10), "dob.invalid");

// Noon UTC keeps the calendar day unchanged when clients render it in local time.
export const toBirthDate = (value: string) => new Date(`${value}T12:00:00Z`);
