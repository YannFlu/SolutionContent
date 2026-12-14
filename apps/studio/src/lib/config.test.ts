import { afterEach, describe, expect, it, vi } from "vitest";
import { devLoginEnabled } from "./config";

afterEach(() => vi.unstubAllEnvs());

describe("Entwicklungsanmeldung", () => {
  it("ist in Production nie aktiv, auch wenn AUTH_DEV_LOGIN gesetzt ist", () => {
    vi.stubEnv("AUTH_DEV_LOGIN", "true");
    vi.stubEnv("SC_ENVIRONMENT", "production");
    expect(devLoginEnabled()).toBe(false);
    vi.stubEnv("SC_ENVIRONMENT", "local");
    expect(devLoginEnabled()).toBe(true);
  });
});
