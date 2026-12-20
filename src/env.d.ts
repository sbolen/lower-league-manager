/// <reference types="astro/client" />
import type { AdminSession } from "./lib/auth";
import type { AuthContext, League, PublicLeague } from "./lib/tenancy";

declare global {
  namespace App {
    interface Locals {
      adminSession?: AdminSession;
      auth?: AuthContext;
      league?: League;
      publicLeague?: PublicLeague;
      basePath?: string;
    }
  }
}

export {};
