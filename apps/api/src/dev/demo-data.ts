import type { HousingInputs } from "@slj/domain";
import type { Container } from "../composition/container.js";
import { LEGAL_VERSIONS } from "../config/legal.js";
import type { SessionUser } from "../modules/identity/ports.js";

const DAY = 24 * 60 * 60 * 1000;

export interface DemoCounts {
  tasks: number;
  options: number;
  places: number;
}

const NO_COSTS: Omit<HousingInputs, "currency"> = {
  rent: 0,
  utilities: 0,
  internet: 0,
  transportation: 0,
  laundry: 0,
  recurringFees: 0,
  deposit: 0,
  applicationFee: 0,
  connectivitySetup: 0,
  furnitureSetup: 0,
  initialGroceries: 0,
  transportationSetup: 0,
};

const DEMO_OPTIONS = [
  {
    label: "Studio on Oak Street",
    inputs: {
      ...NO_COSTS,
      currency: "USD",
      rent: 110000,
      utilities: 9000,
      internet: 5000,
      transportation: 7000,
      laundry: 3000,
      deposit: 110000,
      applicationFee: 5000,
    },
    riskKeys: [] as const,
  },
  {
    label: "Room near the light rail",
    inputs: { ...NO_COSTS, currency: "USD", rent: 82000, deposit: 82000 },
    riskKeys: ["NO_WRITTEN_LEASE"] as const,
  },
];

const DEMO_TASK_TITLE = "Buy a desk lamp";
const COMPLETED_KEYS = ["before.travel.documents_copies", "before.safety.emergency_contacts"];

/**
 * Gives one account a realistic move: an onboarded mover (Chicago to Phoenix in 12 days), two finished
 * baseline tasks, one personal task, two housing options and a saved demo place. It only calls services,
 * so the data is exactly what the app would have made, and a second run adds nothing.
 */
export async function seedDemoUser(container: Container, user: SessionUser): Promise<DemoCounts> {
  const arrival = new Date(container.clock.now() + 12 * DAY).toISOString().slice(0, 10);
  await container.onboarding.complete(user.id, {
    origin: "Chicago",
    destination: "Phoenix",
    arrivalDate: arrival,
    arrivalTime: "15:40",
    monthlyBudgetMinor: 240000,
    housingStatus: "SEARCHING",
    housingBudgetMinor: 125000,
    transportPrefs: ["PUBLIC_TRANSIT", "RIDESHARE"],
    ageConfirmed: true,
    analyticsConsent: "denied",
    acceptedTermsVersion: LEGAL_VERSIONS.termsVersion,
    acceptedPrivacyVersion: LEGAL_VERSIONS.privacyVersion,
  });
  // The demo city is placed on the map by the profile-changed handler.
  await container.dispatcher.drain(20);

  const tasks = await container.tasks.list(user.id);
  for (const key of COMPLETED_KEYS) {
    const task = tasks.find((t) => t.templateKey === key);
    if (task !== undefined && task.status !== "DONE") {
      await container.tasks.update(user.id, task.id, { status: "DONE" });
    }
  }
  if (!tasks.some((t) => t.title === DEMO_TASK_TITLE)) {
    await container.tasks.create(user.id, {
      title: DEMO_TASK_TITLE,
      priority: "LOW",
      category: "DAILY_LIVING",
      dueDate: null,
    });
  }

  const existing = await container.housing.list(user.id);
  for (const option of DEMO_OPTIONS) {
    if (existing.options.some((o) => o.label === option.label)) continue;
    await container.housing.create(user.id, {
      label: option.label,
      inputs: option.inputs,
      riskKeys: [...option.riskKeys],
      inputSource: "MANUAL",
    });
  }

  let places = 0;
  const grocery = await container.placesService.essential(user, "GROCERY");
  const first = grocery.places[0];
  if (grocery.status === "ok" && grocery.demo && first !== undefined) {
    await container.placesService.save(user.id, {
      provider: first.provider,
      externalId: first.externalId,
      name: first.name,
      category: first.category,
      address: first.address,
      lat: first.lat,
      lng: first.lng,
    });
    places = 1;
  }

  return {
    tasks: (await container.tasks.list(user.id)).length,
    options: (await container.housing.list(user.id)).options.length,
    places: (await container.placesService.listSaved(user.id)).places.length || places,
  };
}
