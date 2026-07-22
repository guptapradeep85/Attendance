import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function safeErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
) {
  if (!(error instanceof Error)) return fallback;
  const message = error.message.toLowerCase();
  if (message.includes("invalid login"))
    return "The email or password is incorrect.";
  if (message.includes("email not confirmed"))
    return "Please verify your email before signing in.";
  if (message.includes("duplicate") || message.includes("unique"))
    return "A matching record already exists.";
  if (
    message.includes("permission") ||
    message.includes("policy") ||
    message.includes("unauthorized")
  ) {
    return "You do not have permission to perform this action.";
  }
  if (message.includes("fetch") || message.includes("network"))
    return "The network is unavailable. Check your connection and retry.";
  return fallback;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
