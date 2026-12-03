declare const __VP_PRODUCTION__: boolean | undefined;

/** True in production builds. Injected by `compiler.define` in next.config.ts; absent under Vitest, which counts as development. */
export const IS_PRODUCTION: boolean = typeof __VP_PRODUCTION__ !== "undefined" && __VP_PRODUCTION__;
