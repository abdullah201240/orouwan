import { z } from "zod";

export const checkoutSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Full name is required")
    .min(2, "Please enter your full name")
    .max(100, "Name cannot exceed 100 characters"),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .regex(
      /^(?:\+?8801[3-9]\d{8}|01[3-9]\d{8}|\+?[1-9]\d{1,14})$/,
      "Enter a valid phone number (e.g., 01XXXXXXXXX or international format)"
    ),
  address: z
    .string()
    .trim()
    .min(1, "Street address is required")
    .min(10, "Please enter a complete address (at least 10 characters)")
    .max(300, "Address cannot exceed 300 characters"),
  email: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: "Please enter a valid email address",
    }),
});

export type CheckoutFormFields = z.infer<typeof checkoutSchema>;
