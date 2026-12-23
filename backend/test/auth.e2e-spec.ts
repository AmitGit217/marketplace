import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { randomUUID } from "crypto";
import request from "supertest";

import { AppModule } from "../src/app.module";

describe("Auth (e2e)", () => {
  let app: INestApplication;
  let token: string;
  let adminPassword: string;

  const publicUser = {
    name: "Test User",
    email: `test-${randomUUID()}@example.com`,
    password: "Password123!",
  };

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

    const seededPassword = process.env.SEED_ADMIN_PASSWORD;
    if (!seededPassword) {
      throw new Error("SEED_ADMIN_PASSWORD is not set");
    }

    adminPassword = seededPassword;
  });

  afterAll(async () => {
    await app.close();
  });

  it("rejects public registration", async () => {
    const res = await request(app.getHttpServer())
      .post("/auth/register")
      .send(publicUser)
      .expect(403);

    expect(res.body.message).toMatch(/registration is disabled/i);
  });

  it("login", async () => {
    const res = await request(app.getHttpServer())
      .post("/auth/login")
      .send({
        email: "admin@example.com",
        password: adminPassword,
      })
      .expect(200);

    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe("admin@example.com");
    expect(res.body.token).toBeDefined();

    token = res.body.token;
  });

  it("me", async () => {
    const res = await request(app.getHttpServer())
      .get("/auth/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.email).toBe("admin@example.com");
  });
});
