// Tests must never touch the network. A test that needs fetch stubs it explicitly with vi.stubGlobal.
export function installFetchGuard(): void {
  const guarded = (input: RequestInfo | URL): Promise<Response> => {
    const target = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    return Promise.reject(new Error(`Network access is blocked in tests: ${target}`));
  };
  globalThis.fetch = guarded;
}
