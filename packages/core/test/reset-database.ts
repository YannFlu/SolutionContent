import { beforeAll } from "vitest";
import { prepareTestDatabase } from "@solutioncontent/database/testing";

beforeAll(async () => {
  await prepareTestDatabase();
});
