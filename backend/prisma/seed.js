import bcrypt from "bcrypt";
import "dotenv/config";
import { prisma } from "../lib/prismaClient.js";


function dateOnly(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

async function main() {
  const today = dateOnly();

  // -------- users --------
  const passwordHash = await bcrypt.hash("dmr", 10);

  const users = [
    { username: "manager", role: "MANAGER", department: "MANAGEMENT" },

    { username: "hr", role: "USER", department: "HR" },
    { username: "sales", role: "USER", department: "SALES" },
    { username: "purchase", role: "USER", department: "PURCHASE" },
    { username: "accounts", role: "USER", department: "ACCOUNTS" },
    { username: "electrical", role: "USER", department: "ELECTRICAL" },
    { username: "powerplant", role: "USER", department: "POWER_PLANT" },
    { username: "production", role: "USER", department: "PRODUCTION" },
  ];

  const createdUsers = {};
  for (const u of users) {
    const created = await prisma.user.upsert({
      where: { username: u.username },
      update: {
        role: u.role,
        department: u.department,
        isActive: true,
      },
      create: {
        username: u.username,
        passwordHash,
        role: u.role,
        department: u.department,
        isActive: true,
      },
      select: { id: true, username: true },
    });
    createdUsers[u.username] = created;
  }

  // -------- templates --------
  const templates = [
    { key: "hr-attendance", name: "HR Attendance Summary", department: "HR" },
    { key: "omc-supply", name: "OMC Supply Data", department: "SALES" },
    { key: "materials-orders", name: "Materials Received + Orders in Hand", department: "PURCHASE" },
    { key: "finished-goods", name: "Finished Goods - For the Day", department: "ACCOUNTS" },
    { key: "electricity-consumption", name: "Electricity Consumption - For the Day", department: "ELECTRICAL" },
    { key: "steam-power-biogas", name: "Steam, Power & Biogas - Today", department: "POWER_PLANT" },
    { key: "process-details", name: "Process Details - Production", department: "PRODUCTION" },
  ];

  const templateByKey = {};
  for (const t of templates) {
    const created = await prisma.formTemplate.upsert({
      where: { key: t.key },
      update: { name: t.name, department: t.department, isActive: true },
      create: t,
      select: { id: true, key: true, department: true },
    });
    templateByKey[t.key] = created;
  }

  // helper for upsert submission + events
  async function upsertSubmission({
    formKey,
    actorUsername,
    status = "SUBMITTED",
    payload,
    message = "Seed submission",
  }) {
    const template = templateByKey[formKey];
    const actor = createdUsers[actorUsername];

    return prisma.formSubmission.upsert({
      where: { templateId_date: { templateId: template.id, date: today } },
      update: {
        status,
        payload,
        updatedById: actor.id,
        events: {
          create: [
            { type: "MANAGER_EDITED", actorId: createdUsers.manager.id, message: "Seed: manager reviewed" },
          ],
        },
      },
      create: {
        templateId: template.id,
        date: today,
        status,
        payload,
        createdById: actor.id,
        updatedById: actor.id,
        events: {
          create: [
            { type: "CREATED", actorId: actor.id, message: "Seed: created" },
            { type: "SUBMITTED", actorId: actor.id, message },
          ],
        },
      },
    });
  }

  // -------- submissions (payloads match your frontend shape) --------

  // HR Attendance: payload { rows: number[][], meta }
  await upsertSubmission({
    formKey: "hr-attendance",
    actorUsername: "hr",
    payload: {
      rows: [
        [54, 18, 17, 19], // Contract Workers: Strength, A, B, C
        [18, 6, 6, 6],    // Boiler & Utilities
        [34, 12, 11, 11], // Distillery
        [2, 1, 1, 0],     // Unskilled Labour
        [11, 4, 4, 3],    // Security Guards
      ],
      meta: { note: "seed" },
    },
    message: "Seed: HR submitted",
  });

  // OMC Supply: payload can be { rows: [...] } — keep flexible
  await upsertSubmission({
    formKey: "omc-supply",
    actorUsername: "sales",
    payload: {
      locations: ["Kurnool", "Banglore", "Chennai"],
      rows: [
        // BPCL_DFG, BPCL_FCI, BPCL_NORMAL, HPCL_FCI, HPCL_NORMAL, IOCL_FCI, IOCL_NORMAL
        [50, 100, 75, 80, 60, 90, 55],
        [0, 0, 0, 45, 30, 0, 25],
        [25, 50, 40, 35, 30, 45, 35],
      ],
      meta: { note: "seed" },
    },
    message: "Seed: Sales submitted",
  });

  // Materials + Orders
  await upsertSubmission({
    formKey: "materials-orders",
    actorUsername: "purchase",
    payload: {
      qtyReceived: {
        maize: 150,
        coal: 200,
        riceHusk: 75,
        riceFci: 442,
      },
      ordersInHand: [
        { vendor: "ABC Suppliers", ordered: 500, lifted: 300, balance: 200 },
        { vendor: "XYZ Traders", ordered: 300, lifted: 320, balance: -20 },
      ],
      meta: { note: "seed" },
    },
    message: "Seed: Purchase submitted",
  });

  // Finished goods
  await upsertSubmission({
    formKey: "finished-goods",
    actorUsername: "accounts",
    payload: {
      ethanolKl: 113,
      wetcakeMt: 450,
      ddgsMt: 320,
      meta: { note: "seed" },
    },
    message: "Seed: Accounts submitted",
  });

  // Electricity consumption (store opening/closing, you compute consumption in frontend)
  await upsertSubmission({
    formKey: "electricity-consumption",
    actorUsername: "electrical",
    payload: {
      rows: [
        { name: "Turbine Generator Power", opening: 12000, closing: 12500 },
        { name: "Power Plant Auxiliaries", opening: 8300, closing: 8500 },
        { name: "Distillery Feeder", opening: 14800, closing: 15000 },
      ],
      meta: { note: "seed" },
    },
    message: "Seed: Electrical submitted",
  });

  // Steam/Power/Biogas
  await upsertSubmission({
    formKey: "steam-power-biogas",
    actorUsername: "powerplant",
    payload: {
      steamPlant: 6359,
      steamMeeDryer: 1250,
      powerConsumption: 53593,
      meta: { note: "seed" },
    },
    message: "Seed: Power Plant submitted",
  });

  // Process details (3 tabs)
  await upsertSubmission({
    formKey: "process-details",
    actorUsername: "production",
    payload: {
      production: {
        washToRs: 116,
        rsRemainingFromWash: 5,
        rsPure: 10,
        rsImpure: 2,
        aaDirectWashToAlcohol: 111,
        aaFromRsToAlcohol: 2,
        sdsFromAa: 5,
        sdsFromRs: 1,
      },
      parameters: {
        starch: 60,
        residualStarch: 1,
        residualSugar: 0,
        alcoholInWash: 13,
        strengthAvg: 99,
      },
      washGrain: {
        totalWashPrepared: 1018,
        totalWashDistilledForAlcohol: 852,
        totalWashDistilled: 895,
        grainDistilled: 510,
      },
      meta: { note: "seed" },
    },
    message: "Seed: Production submitted",
  });

  // -------- Stock config (date-wise) --------
  await prisma.stockConfig.upsert({
    where: { date: today },
    update: {
      payload: {
        Coal: { opening: 100, closing: 80 },
        "Rice Husk": { opening: 60, closing: 55 },
        Rice: { opening: 120, closing: 110 },
        Maize: { opening: 200, closing: 180 },
        DDGS: { opening: 40, closing: 42 },
        Ethanol: { opening: 25, closing: 30 },
      },
      updatedById: createdUsers.manager.id,
    },
    create: {
      date: today,
      payload: {
        Coal: { opening: 100, closing: 80 },
        "Rice Husk": { opening: 60, closing: 55 },
        Rice: { opening: 120, closing: 110 },
        Maize: { opening: 200, closing: 180 },
        DDGS: { opening: 40, closing: 42 },
        Ethanol: { opening: 25, closing: 30 },
      },
      createdById: createdUsers.manager.id,
      updatedById: createdUsers.manager.id,
    },
  });

  console.log("Seed done: users, templates, submissions, events, stockConfig");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });