import { test, expect } from "@playwright/test";

const email = process.env.E2E_USER_EMAIL;
const password = process.env.E2E_USER_PASSWORD;
const userId = process.env.E2E_USER_ID;
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecret = process.env.SUPABASE_SECRET_KEY;
const supabasePublishable = process.env.SUPABASE_PUBLISHABLE_KEY;

type DraftRow = {
  id: string;
  setup_mode: string;
  step_data: Record<string, Record<string, unknown>>;
  fixture_key: string | null;
  last_saved_at: string;
};

async function readDraft(organizationKey: string): Promise<DraftRow> {
  const params = new URLSearchParams({
    organization_key: `eq.${organizationKey}`,
    select: "id,setup_mode,step_data,fixture_key,last_saved_at",
  });
  const response = await fetch(`${supabaseUrl}/rest/v1/hotel_setup_drafts?${params}`, {
    headers: { apikey: supabaseSecret! },
  });
  const body = await response.text();
  expect(response.ok, body).toBeTruthy();
  const rows = JSON.parse(body) as DraftRow[];
  expect(rows).toHaveLength(1);
  return rows[0];
}

test("setup center persists, recovers from failure, and keeps the 85-key pilot idempotent", async ({
  page,
}) => {
  test.setTimeout(60_000);
  test.skip(
    !email || !password || !userId || !supabaseUrl || !supabaseSecret || !supabasePublishable,
    "Set E2E user and Supabase backend variables to run the authenticated browser/database test.",
  );

  const organizationKey = `setup:${userId}`;
  const pilotOrganizationKey = `pilot:${userId}:palm-oasis`;
  const successfulLegalName = `HotelJoy Synthetic ${Date.now()} Private Limited`;
  const recoveredLegalName = `${successfulLegalName} Recovered`;

  const loginResponse = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: supabasePublishable!, "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const loginBody = await loginResponse.text();
  expect(loginResponse.ok, loginBody).toBeTruthy();
  const session = JSON.parse(loginBody);
  expect(session.user?.id).toBe(userId);
  const projectRef = new URL(supabaseUrl!).hostname.split(".")[0];
  await page.addInitScript(
    ({ storageKey, authenticatedSession }) => {
      window.localStorage.setItem(storageKey, JSON.stringify(authenticatedSession));
    },
    { storageKey: `sb-${projectRef}-auth-token`, authenticatedSession: session },
  );
  await page.goto("/setup");

  await expect(page.getByText("Hotel Setup Center", { exact: true })).toBeVisible();
  const verifiedEdge = page.getByText("Cloudflare Edge Verified", { exact: true });
  const unverifiedEdge = page.getByText("Edge security not verified", { exact: true });
  await expect.poll(async () => (await verifiedEdge.count()) + (await unverifiedEdge.count())).toBe(1);

  await page.getByRole("button", { name: /Assisted Onboarding/ }).click();
  await expect(page.getByTestId("save-status")).toHaveText("Saved", { timeout: 15_000 });
  await expect.poll(async () => (await readDraft(organizationKey)).setup_mode).toBe(
    "ASSISTED_ONBOARDING",
  );

  await page.reload();
  await expect(page.getByText("Business Configuration", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mode", exact: true }).click();
  await expect(page.getByRole("button", { name: /Assisted Onboarding/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.getByRole("button", { name: "Business", exact: true }).click();
  await page.getByLabel("Registered Business Legal Name").fill(successfulLegalName);
  await page.getByLabel("Tax Registration Type").fill("GST");
  await page.getByLabel("GSTIN / Tax ID").fill("30AAECH8500A1Z9");
  await page.getByLabel("GSTIN / Tax ID").press("Tab");
  await expect(page.getByTestId("save-status")).toHaveText("Saved", { timeout: 15_000 });
  await expect
    .poll(async () => (await readDraft(organizationKey)).step_data.BUSINESS_IDENTITY?.legalName)
    .toBe(successfulLegalName);

  await page.reload();
  await expect(page.getByText("Property Configuration", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Business", exact: true }).click();
  await expect(page.getByLabel("Registered Business Legal Name")).toHaveValue(successfulLegalName);
  await expect(page.getByLabel("GSTIN / Tax ID")).toHaveValue("30AAECH8500A1Z9");

  let failNextWrite = true;
  await page.route("**/*", async (route) => {
    if (failNextWrite && route.request().method() === "POST") {
      failNextWrite = false;
      await route.abort("connectionfailed");
      return;
    }
    await route.continue();
  });
  await page.getByLabel("Registered Business Legal Name").fill(`${successfulLegalName} Failed`);
  await page.getByLabel("Registered Business Legal Name").press("Tab");
  await expect(page.getByTestId("save-status")).toHaveText("Save failed");
  expect((await readDraft(organizationKey)).step_data.BUSINESS_IDENTITY?.legalName).toBe(
    successfulLegalName,
  );

  await page.unroute("**/*");
  await page.getByLabel("Registered Business Legal Name").fill(recoveredLegalName);
  await page.getByLabel("Registered Business Legal Name").press("Tab");
  await expect(page.getByTestId("save-status")).toHaveText("Saved", { timeout: 15_000 });
  await expect
    .poll(async () => (await readDraft(organizationKey)).step_data.BUSINESS_IDENTITY?.legalName)
    .toBe(recoveredLegalName);

  const pilotButton = page.getByRole("button", { name: "Run 1-Click Hotel Pilot (85 Keys)" });
  await pilotButton.click();
  await expect(page.getByText(/85 Rooms initialized/)).toBeVisible();
  const firstPilot = await readDraft(pilotOrganizationKey);
  expect(firstPilot.step_data.ROOM_INVENTORY?.roomCount).toBe(85);
  expect(firstPilot.fixture_key).toBe("palm-oasis-85-v1");

  await pilotButton.evaluate((button) => (button as HTMLButtonElement).click());
  await expect
    .poll(async () => (await readDraft(pilotOrganizationKey)).last_saved_at)
    .not.toBe(firstPilot.last_saved_at);
  const secondPilot = await readDraft(pilotOrganizationKey);
  expect(secondPilot.id).toBe(firstPilot.id);
});
