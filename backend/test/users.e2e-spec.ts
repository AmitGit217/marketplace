import {
  INestApplication,
  ValidationPipe,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from "@jest/globals";
import request from "supertest";

import { AppModule } from "../src/app.module";

describe("Users (e2e)", () => {
  let app: INestApplication;
  let adminToken: string;
  let sellerToken: string;
  let userId: number;
  let sellerId: number;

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

    const unique = Date.now();
    const sellerEmail = `seller${unique}@example.com`;
    const sellerPassword = "Password123!";

    const seller = await request(app.getHttpServer())
      .post("/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Seller User",
        email: sellerEmail,
        password: sellerPassword,
        role: "user",
      })
      .expect(201);

    sellerId = seller.body.id;

    const sellerLogin = await request(app.getHttpServer())
      .post("/auth/login")
      .send({
        email: sellerEmail,
        password: sellerPassword,
      })
      .expect(200);

    sellerToken = sellerLogin.body.token;

    const res = await request(app.getHttpServer())
      .post("/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Test User",
        email: `user${unique}@example.com`,
        password: "Password123!",
        role: "user",
      })
      .expect(201);

    userId = res.body.id;

    expect(userId).toBeDefined();
    expect(res.body.email).toBe(
      `user${unique}@example.com`,
    );
    expect(res.body.password).toBeUndefined();
  });

  afterAll(async () => {
    if (sellerId) {
      await request(app.getHttpServer())
        .delete(`/users/${sellerId}`)
        .set("Authorization", `Bearer ${adminToken}`);
    }

    await app.close();
  });

  it("rejects unauthenticated user creation", async () => {
    await request(app.getHttpServer())
      .post("/users")
      .send({
        name: "Intruder",
        email: `intruder-${Date.now()}@example.com`,
        password: "Password123!",
      })
      .expect(401);
  });

  it("rejects user creation by a non-admin", async () => {
    await request(app.getHttpServer())
      .post("/users")
      .set("Authorization", `Bearer ${sellerToken}`)
      .send({
        name: "Staff Account",
        email: `staff-${Date.now()}@example.com`,
        password: "Password123!",
        role: "user",
      })
      .expect(403);
  });

  it("get users", async () => {
    const res = await request(app.getHttpServer())
      .get("/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.some((u: any) => u.id === userId)).toBe(
      true,
    );
  });

  it("get user by id", async () => {
    const res = await request(app.getHttpServer())
      .get(`/users/${userId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.id).toBe(userId);
  });

  it("update user", async () => {
    const res = await request(app.getHttpServer())
      .patch(`/users/${userId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated",
      })
      .expect(200);

    expect(res.body.name).toBe("Updated");
  });

  it("get user sales", async () => {
    const res = await request(app.getHttpServer())
      .get(`/users/${userId}/sales`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
  });

  it("delete user", async () => {
    await request(app.getHttpServer())
      .delete(`/users/${userId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);
  });

  it("user should not exist after delete", async () => {
    await request(app.getHttpServer())
      .get(`/users/${userId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(404);
  });
});
