"use client";

import { createContext, useContext, type ReactNode } from "react";
import { db, type VillageDb } from "./db";
import { demoDb } from "./demoDb";

const DbContext = createContext<VillageDb>(db);

/** Chooses which database the repositories use. Demo mode binds every hook to "village-demo". */
export function DbProvider({ demo, children }: { demo: boolean; children: ReactNode }) {
  return <DbContext.Provider value={demo ? demoDb : db}>{children}</DbContext.Provider>;
}

export function useDb(): VillageDb {
  return useContext(DbContext);
}
