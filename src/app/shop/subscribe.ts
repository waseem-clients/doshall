"use server";

import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { z } from "zod";

export async function subscribe(_: string, data: FormData) {
  const result = z.email().max(254).safeParse(data.get("email"));
  if (!result.success) return "Please enter a valid email address.";
  const email = result.data.toLowerCase();
  const key = createHash("sha256").update(email).digest("hex");
  try {
    await mkdir(".newsletter", { recursive: true, mode: 0o700 });
    await writeFile(".newsletter/" + key + ".json", JSON.stringify({
      email, subscribedAt: new Date().toISOString(),
    }), { flag: "wx", mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") return "Could not sign you up. Please try again later.";
  }
  return "Thanks for joining the Doshell list!";
}
