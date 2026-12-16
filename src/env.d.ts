/// <reference types="astro/client" />
import type { AdminSession } from "./lib/auth";

declare global {
  namespace App {
    interface Locals {
      adminSession?: AdminSession;
    }
  }
}

export {};
