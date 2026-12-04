import { VillageDb } from "./db";

/** The Demo Village lives in its own database, so demo mode never reads or writes the user's "village" data. */
export const demoDb = new VillageDb("village-demo");
