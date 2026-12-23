import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import request from "supertest";

import { AppModule } from "../src/app.module";

describe("Dashboard (e2e)", () => {
  let app: INestApplication;
  let adminToken: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );

    await app.init();

    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    if (!adminPassword) {
      throw new Error("SEED_ADMIN_PASSWORD is not set");
    }

    const login = await request(app.getHttpServer())
      .post("/auth/login")
      .send({
        email: "admin@example.com",
        password: adminPassword,
      })
      .expect(200);

    adminToken = login.body.token;
  });

  afterAll(async () => {
    await app.close();
  });

  it("get dashboard data", async () => {
    const res = await request(app.getHttpServer())
      .get("/dashboard")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.message).toBe(
      "Dashboard data fetched successfully",
    );

    expect(res.body.data).toBeDefined();
    expect(res.body.data.inventory).toBeDefined();
    expect(res.body.data.recent).toBeDefined();

    expect(typeof res.body.data.inventory.totalVehicles).toBe(
      "number",
    );
    expect(typeof res.body.data.inventory.availableVehicles).toBe(
      "number",
    );
    expect(typeof res.body.data.inventory.soldVehicles).toBe(
      "number",
    );
    expect(typeof res.body.data.recent.sales).toBe("number");
    expect(typeof res.body.data.recent.revenue).toBe("number");
    expect(Array.isArray(res.body.data.yearly)).toBe(true);
  });
});
