/** Property-test run count. CI uses FC_RUNS=200 by default; the final verification runs FC_RUNS=1000. */
export const NUM_RUNS = Number(process.env["FC_RUNS"] ?? 200);
