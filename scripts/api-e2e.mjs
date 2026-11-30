/* RYDORA end-to-end API test
 * Usage: node scripts/api-e2e.mjs  (dev server must be running)
 * Env: BASE_URL (default http://localhost:3000), ADMIN_EMAIL, ADMIN_PASSWORD
 */
const BASE = process.env.BASE_URL || "http://localhost:3000";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@rydora.app";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Rydora@2026";

const jars = { user: "", driver1: "", driver2: "", admin: "" };
const results = [];
let failed = 0;

function log(message) {
  console.log(message);
}

function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  if (!ok) failed += 1;
  log(`${ok ? "  \u2713" : "  \u2717"} ${name}${detail ? ` — ${detail}` : ""}`);
}

function assert(name, condition, detail = "") {
  record(name, Boolean(condition), detail);
  if (!condition) throw new Error(`Assertion failed: ${name}${detail ? ` (${detail})` : ""}`);
}

function cookieNameFor(jarKey) {
  if (jarKey.startsWith("driver")) return "rydora_driver";
  return `rydora_${jarKey}`;
}

function pickCookie(res, jarKey) {
  const all = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
  const name = `${cookieNameFor(jarKey)}=`;
  const match = all.find((cookie) => cookie.startsWith(name));
  if (match) return match.split(";")[0];
  return null;
}

async function api(path, { method = "GET", body, role, saveAs, headers = {} } = {}) {
  const finalHeaders = { Accept: "application/json", ...headers };
  if (body !== undefined) finalHeaders["Content-Type"] = "application/json";
  if (role && jars[role]) finalHeaders.Cookie = jars[role];
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (saveAs) {
    const cookie = pickCookie(response, saveAs);
    if (cookie) jars[saveAs] = cookie;
  }
  let data = null;
  const text = await response.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  return { status: response.status, data };
}

function expectOk(res, name) {
  assert(name, res.status >= 200 && res.status < 300, `HTTP ${res.status} ${res.data?.message || ""}`);
  return res.data;
}

const stamp = Date.now().toString().slice(-8);
const password = "Rydora@2026";
const userEmail = `e2e.user.${stamp}@rydora.test`;
const driver1Email = `e2e.driver1.${stamp}@rydora.test`;
const driver2Email = `e2e.driver2.${stamp}@rydora.test`;

const pickup = { lat: 24.8607, lng: 67.021, address: "Saddar Town, Karachi", label: "Saddar" };
const destination = { lat: 24.8923, lng: 67.0643, address: "Gulshan-e-Iqbal, Karachi", label: "National Stadium" };

function vehicle(make, model, plate) {
  return {
    category: "economy",
    make,
    model,
    year: 2021,
    color: "White",
    plateNumber: plate,
    seats: 4,
  };
}

function documents() {
  return [
    { type: "license", label: "Driving licence", url: "/uploads/e2e/license.pdf" },
    { type: "id_card", label: "CNIC", url: "/uploads/e2e/cnic.pdf" },
    { type: "vehicle_registration", label: "Registration book", url: "/uploads/e2e/registration.pdf" },
  ];
}

async function main() {
  log(`\nRYDORA API E2E — ${BASE}\n`);

  // Health
  const health = await api("/api/health");
  expectOk(health, "Health endpoint responds");
  assert("Database is connected", health.data?.database === "connected", health.data?.database);

  // Accounts
  const userReg = await api("/api/auth/register/user", {
    method: "POST",
    saveAs: "user",
    body: { name: "E2E Passenger", email: userEmail, phone: `+9230${stamp.slice(0, 7)}`, password },
  });
  expectOk(userReg, "Passenger registers");
  const userCookie = jars.user;
  assert("Passenger session cookie issued", Boolean(userCookie));
  const passengerId = userReg.data.account.id;

  const d1 = await api("/api/auth/register/driver", {
    method: "POST",
    saveAs: "driver1",
    body: {
      name: "E2E Driver One",
      email: driver1Email,
      phone: `+9231${stamp.slice(0, 7)}`,
      password,
      vehicle: vehicle("Suzuki", "Alto", `E2E-${stamp}-A`),
      documents: documents(),
    },
  });
  expectOk(d1, "Driver one registers with vehicle + documents");
  const driver1Id = d1.data.account.id;
  const driver1Cookie = jars.driver1;

  const d2 = await api("/api/auth/register/driver", {
    method: "POST",
    saveAs: "driver2",
    body: {
      name: "E2E Driver Two",
      email: driver2Email,
      phone: `+9232${stamp.slice(0, 7)}`,
      password,
      vehicle: vehicle("Toyota", "Corolla", `E2E-${stamp}-B`),
      documents: documents(),
    },
  });
  expectOk(d2, "Driver two registers with vehicle + documents");
  const driver2Id = d2.data.account.id;
  assert("Driver two session cookie issued", Boolean(jars.driver2));

  assert("Driver one starts pending verification", d1.data.account.verificationStatus === "pending");

  // Driver cannot go online before approval
  const earlyOnline = await api("/api/driver/availability", {
    method: "POST",
    role: "driver1",
    body: { isOnline: true, ...pickup },
  });
  assert("Unapproved driver blocked from going online", earlyOnline.status === 403, `HTTP ${earlyOnline.status}`);

  // Admin
  const adminLogin = await api("/api/auth/login", {
    method: "POST",
    saveAs: "admin",
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: "admin" },
  });
  expectOk(adminLogin, "Admin signs in");
  assert("Admin session cookie issued", Boolean(jars.admin));

  const pending = await api("/api/admin/drivers?verificationStatus=pending&limit=50", { role: "admin" });
  expectOk(pending, "Admin lists pending driver applications");
  const pendingIds = (pending.data.drivers || []).map((driver) => driver.id);
  assert("Both e2e drivers appear as pending", pendingIds.includes(driver1Id) && pendingIds.includes(driver2Id));

  const approve1 = await api(`/api/admin/drivers/${driver1Id}`, {
    method: "PATCH",
    role: "admin",
    body: { action: "approve" },
  });
  expectOk(approve1, "Admin approves driver one");
  assert("Driver one approved", approve1.data.driver.verificationStatus === "approved");

  const approve2 = await api(`/api/admin/drivers/${driver2Id}`, {
    method: "PATCH",
    role: "admin",
    body: { action: "approve" },
  });
  expectOk(approve2, "Admin approves driver two");

  // Drivers go online
  for (const [label, role] of [["one", "driver1"], ["two", "driver2"]]) {
    const online = await api("/api/driver/availability", {
      method: "POST",
      role,
      body: { isOnline: true, lat: pickup.lat + (label === "two" ? 0.004 : 0), lng: pickup.lng, address: "Saddar, Karachi" },
    });
    expectOk(online, `Driver ${label} goes online`);
    assert(`Driver ${label} is online`, online.data.account.isOnline === true);
  }

  const nearby = await api(`/api/drivers/nearby?lat=${pickup.lat}&lng=${pickup.lng}&radius=10`, { role: "user" });
  expectOk(nearby, "Passenger lists nearby online drivers");
  const nearbyIds = (nearby.data.drivers || []).map((driver) => driver.id);
  assert("Nearby list includes both approved drivers", nearbyIds.includes(driver1Id) && nearbyIds.includes(driver2Id));

  // Ride creation
  const rideRes = await api("/api/rides", {
    method: "POST",
    role: "user",
    body: { pickup, destination, vehicleType: "economy" },
  });
  expectOk(rideRes, "Passenger creates a ride request");
  const ride = rideRes.data.ride;
  assert("Ride starts searching", ride.status === "searching", ride.status);
  assert("Suggested fare calculated", ride.suggestedFare > 0, String(ride.suggestedFare));
  assert("Nearby drivers notified", (rideRes.data.notifiedDrivers || 0) >= 2, String(rideRes.data.notifiedDrivers));

  const feed1 = await api("/api/driver/requests", { role: "driver1" });
  expectOk(feed1, "Driver one fetches request feed");
  const feedRide1 = (feed1.data.rides || []).find((item) => item.id === ride.id);
  assert("Ride visible in driver one feed", Boolean(feedRide1));

  const feed2 = await api("/api/driver/requests", { role: "driver2" });
  expectOk(feed2, "Driver two fetches request feed");
  assert("Ride visible in driver two feed", (feed2.data.rides || []).some((item) => item.id === ride.id));

  // Offers
  const acceptOffer = await api(`/api/rides/${ride.id}/offers`, {
    method: "POST",
    role: "driver1",
    body: { kind: "accept", amount: ride.offeredFare },
  });
  expectOk(acceptOffer, "Driver one accepts the offered fare");
  const counterAmount = Math.round(ride.suggestedFare);
  const counterOffer = await api(`/api/rides/${ride.id}/offers`, {
    method: "POST",
    role: "driver2",
    body: { kind: "counter", amount: counterAmount, message: "I can take you now." },
  });
  expectOk(counterOffer, "Driver two sends a counter offer");
  assert("Counter amount recorded", counterOffer.data.offer.amount === counterAmount);

  const offers = await api(`/api/rides/${ride.id}/offers`, { role: "user" });
  expectOk(offers, "Passenger fetches ride offers");
  assert("Two offers received", (offers.data.offers || []).length === 2, String(offers.data.offers?.length));

  const select = await api(`/api/rides/${ride.id}/select`, {
    method: "POST",
    role: "user",
    body: { offerId: counterOffer.data.offer.id },
  });
  expectOk(select, "Passenger selects driver two's counter offer");
  const acceptedRide = select.data.ride;
  assert("Ride is accepted", acceptedRide.status === "accepted", acceptedRide.status);
  assert("Agreed fare equals counter offer", acceptedRide.agreedFare === counterAmount, String(acceptedRide.agreedFare));
  assert("Assigned driver is driver two", acceptedRide.driver?.id === driver2Id, acceptedRide.driver?.id);

  const d1Active = await api("/api/driver/active-ride", { role: "driver1" });
  expectOk(d1Active, "Driver one active ride endpoint responds");
  assert("Driver one has no active ride", !d1Active.data.ride);

  // Status progression
  for (const status of ["arriving", "arrived", "in_progress", "completed"]) {
    const step = await api(`/api/rides/${ride.id}/status`, {
      method: "POST",
      role: "driver2",
      body: { status },
    });
    expectOk(step, `Driver advances ride to ${status}`);
    assert(`Ride status is ${status}`, step.data.ride.status === status, step.data.ride.status);
  }

  // Commission + wallet
  const wallet = await api("/api/driver/wallet", { role: "driver2" });
  expectOk(wallet, "Driver two wallet loads");
  const expectedCommission = Math.round(counterAmount * 0.1 * 100) / 100;
  const expectedEarning = Math.round((counterAmount - expectedCommission) * 100) / 100;
  assert(
    "10% commission recorded in wallet",
    Math.abs((wallet.data.wallet.totalCommission || 0) - expectedCommission) < 0.01,
    `${wallet.data.wallet.totalCommission} vs ${expectedCommission}`,
  );
  assert(
    "Driver earning recorded",
    Math.abs((wallet.data.wallet.totalEarned || 0) - expectedEarning) < 0.01,
    `${wallet.data.wallet.totalEarned} vs ${expectedEarning}`,
  );
  assert(
    "Unfunded commission becomes pending debt",
    Math.abs((wallet.data.wallet.pendingCommission || 0) - expectedCommission) < 0.01,
    String(wallet.data.wallet.pendingCommission),
  );

  const earnings = await api("/api/driver/earnings", { role: "driver2" });
  expectOk(earnings, "Driver earnings report loads");
  assert("Earnings summary includes completed ride", (earnings.data.summary?.lifetime?.rides || 0) >= 1, JSON.stringify(earnings.data.summary?.lifetime || {}));

  // Rating
  const review = await api(`/api/rides/${ride.id}/rate`, {
    method: "POST",
    role: "user",
    body: { rating: 5, comment: "Smooth and polite." },
  });
  expectOk(review, "Passenger rates completed ride");
  assert("Review recorded with rating", review.data.review?.rating === 5);
  assert("Driver rating recalculated", review.data.driverRating?.average === 5);
  const reRate = await api(`/api/rides/${ride.id}/rate`, {
    method: "POST",
    role: "user",
    body: { rating: 4 },
  });
  assert("Duplicate rating rejected", reRate.status === 409, `HTTP ${reRate.status}`);

  // Top-up flow
  const topUp = await api("/api/driver/wallet/topups", {
    method: "POST",
    role: "driver2",
    body: { amount: 500, method: "Bank Transfer", reference: `E2E-TOPUP-${stamp}` },
  });
  expectOk(topUp, "Driver submits a wallet top-up request");
  const topUpId = topUp.data.request.id;
  assert("Top-up starts pending", topUp.data.request.status === "pending");

  const topUps = await api("/api/admin/wallet/topups?status=pending&limit=50", { role: "admin" });
  expectOk(topUps, "Admin lists pending top-up requests");
  assert("Submitted top-up visible to admin", (topUps.data.requests || []).some((item) => item.id === topUpId));

  const approveTopUp = await api(`/api/admin/wallet/topups/${topUpId}`, {
    method: "PATCH",
    role: "admin",
    body: { action: "approve" },
  });
  expectOk(approveTopUp, "Admin approves top-up");
  assert("Top-up approved", approveTopUp.data.request.status === "approved");

  const duplicateApprove = await api(`/api/admin/wallet/topups/${topUpId}`, {
    method: "PATCH",
    role: "admin",
    body: { action: "approve" },
  });
  assert("Duplicate approval rejected", duplicateApprove.status === 409, `HTTP ${duplicateApprove.status}`);

  const walletAfter = await api("/api/driver/wallet", { role: "driver2" });
  expectOk(walletAfter, "Wallet reloads after top-up");
  assert("Pending commission cleared from top-up", (walletAfter.data.wallet.pendingCommission || 0) === 0, String(walletAfter.data.wallet.pendingCommission));
  assert(
    "Remaining balance is top-up minus debt",
    Math.abs((walletAfter.data.wallet.balance || 0) - (500 - expectedCommission)) < 0.01,
    `${walletAfter.data.wallet.balance} vs ${500 - expectedCommission}`,
  );
  const ledgerTypes = (walletAfter.data.transactions || []).map((item) => item.type);
  assert("Ledger records top-up", ledgerTypes.includes("topup"));
  assert("Ledger records commission settlement", ledgerTypes.includes("commission_settlement"));

  // Rejected top-up
  const rejected = await api("/api/driver/wallet/topups", {
    method: "POST",
    role: "driver2",
    body: { amount: 100, method: "JazzCash", reference: `E2E-REJECT-${stamp}` },
  });
  expectOk(rejected, "Driver submits a second top-up request");
  const rejectRes = await api(`/api/admin/wallet/topups/${rejected.data.request.id}`, {
    method: "PATCH",
    role: "admin",
    body: { action: "reject", reason: "Reference could not be verified." },
  });
  expectOk(rejectRes, "Admin rejects top-up with a reason");
  assert("Top-up rejected", rejectRes.data.request.status === "rejected");

  const rejectWithoutReason = await api(`/api/admin/wallet/topups/${rejected.data.request.id}`, {
    method: "PATCH",
    role: "admin",
    body: { action: "reject" },
  });
  assert("Reject without reason is blocked", rejectWithoutReason.status === 422 || rejectWithoutReason.status === 409, `HTTP ${rejectWithoutReason.status}`);

  // Commissions reports
  const commissions = await api("/api/admin/commissions?range=monthly", { role: "admin" });
  expectOk(commissions, "Admin commission report loads");
  assert("Commission report totals one ride", (commissions.data.lifetime?.rides || 0) >= 1, JSON.stringify(commissions.data.lifetime || {}));
  assert("Commission report has per-driver breakdown", (commissions.data.byDriver || []).length >= 1);

  // Cancellation flow
  const ride2Res = await api("/api/rides", {
    method: "POST",
    role: "user",
    body: { pickup: destination, destination: pickup, vehicleType: "economy", offeredFare: 250 },
  });
  expectOk(ride2Res, "Passenger creates a second ride");
  const ride2 = ride2Res.data.ride;

  const offer2 = await api(`/api/rides/${ride2.id}/offers`, {
    method: "POST",
    role: "driver1",
    body: { kind: "accept", amount: ride2.offeredFare },
  });
  expectOk(offer2, "Driver one accepts second ride");

  const select2 = await api(`/api/rides/${ride2.id}/select`, {
    method: "POST",
    role: "user",
    body: { offerId: offer2.data.offer.id },
  });
  expectOk(select2, "Passenger selects driver for second ride");

  const cancel = await api(`/api/rides/${ride2.id}/cancel`, {
    method: "POST",
    role: "user",
    body: { reason: "Plans changed, testing cancellation flow." },
  });
  expectOk(cancel, "Passenger cancels accepted ride");
  assert("Ride cancelled", cancel.data.ride.status === "cancelled", cancel.data.ride.status);

  const d1ActiveAfter = await api("/api/driver/active-ride", { role: "driver1" });
  expectOk(d1ActiveAfter, "Driver one active ride reloads after cancellation");
  assert("Driver one freed after cancellation", !d1ActiveAfter.data.ride);

  // Notifications + stats + settings
  const notifications = await api("/api/notifications?role=user", { role: "user" });
  expectOk(notifications, "Passenger notifications load");
  assert("Passenger has notifications", (notifications.data.notifications || []).length > 0);

  const adminStats = await api("/api/admin/stats", { role: "admin" });
  expectOk(adminStats, "Admin dashboard stats load");
  assert("Stats count completed ride", adminStats.data.stats.completedRides >= 1, String(adminStats.data.stats.completedRides));
  assert("Stats count commission", adminStats.data.stats.totalCommission > 0, String(adminStats.data.stats.totalCommission));

  const userStats = await api("/api/users/me/stats", { role: "user" });
  expectOk(userStats, "Passenger stats load");

  const settings = await api("/api/settings/public");
  expectOk(settings, "Public settings load");
  assert("Commission rate exposed", settings.data.settings?.commissionPercent === 10);

  // Guard checks
  const unauthRide = await api("/api/rides", { method: "POST", body: { pickup, destination } });
  assert("Ride creation requires auth", unauthRide.status === 401, `HTTP ${unauthRide.status}`);

  const userAsAdmin = await api("/api/admin/stats", { role: "user" });
  assert("Admin endpoint rejects passenger session", userAsAdmin.status === 401 || userAsAdmin.status === 403, `HTTP ${userAsAdmin.status}`);

  // Summary
  log(`\n${results.length - failed}/${results.length} checks passed.\n`);
  if (failed) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`\nE2E aborted: ${error.message}\n`);
  log(`${results.filter((r) => r.ok).length}/${results.length} checks passed before abort.`);
  process.exitCode = 1;
});
