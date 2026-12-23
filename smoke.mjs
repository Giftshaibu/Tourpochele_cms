import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(3500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 100));
  });
  await p.emulateMedia({ reducedMotion: "reduce" });
  if (process.env.OFFLINE) {
    const html = readFileSync("Tourpochele-demo.html", "utf8");
    await p.route("**/*", (route) =>
      route.request().isNavigationRequest()
        ? route.fulfill({ contentType: "text/html", body: html })
        : route.abort(),
    );
    await p.context().setOffline(true);
  }
  await p.goto("http://localhost:3000");
  await p.getByText("Today’s reminders").waitFor();
  const click = (name) =>
    p
      .getByRole("button", { name, exact: true })
      .filter({ visible: true })
      .first()
      .click();
  for (const width of [1440, 768, 390]) {
    await p.setViewportSize({ width, height: 900 });
    const logo = p.locator(".wordmark:visible img").first();
    await logo.evaluate((img) => img.decode());
    assert.equal(await logo.evaluate((img) => img.naturalWidth), 250);
    assert(await p.locator("link[rel=icon]").count());
    await p.screenshot({ path: "/tmp/" + width + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await p.locator(".task").first().click();
  await click("Open WhatsApp");
  await click("Yes, mark as sent");
  await p.keyboard.press("Control+k");
  assert(
    await p
      .locator("header input")
      .evaluate((el) => document.activeElement === el),
  );
  await click("Clients");
  await click("Add client");
  const fill = (k, v) => p.locator('[name="' + k + '"]').fill(v);
  await fill("name", "Test Person");
  await fill("phone", "0999999999");
  await p.locator("[name=WhatsApp]").check();
  await click("Save");
  await p
    .getByRole("button", { name: /Test Person/ })
    .first()
    .click();
  await click("Add booking");
  await fill("reference", "T123");
  await fill("origin", "Blantyre");
  await fill("destination", "Paris");
  await fill("departure", "2030-05-03T12:30");
  await p.locator("[name=status]").selectOption("Confirmed");
  await click("Save");
  await click("More");
  await click("Bookings");
  await p.getByText(/T123/).first().waitFor();
  for (const name of ["Calendar", "Activity", "Templates", "Settings"]) {
    await click("More");
    await click(name);
    await p.waitForTimeout(100);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name,
    );
  }
  await p
    .getByRole("button", { name: /Enquiry follow-up/ })
    .first()
    .click();
  const choices = p.locator("input[name=channels]");
  assert.equal(await choices.count(), 3);
  for (const input of await choices.all()) await input.check();
  p.once("dialog", (dialog) => dialog.accept());
  await click("Save");
  await p
    .getByText(/WhatsApp, SMS, Email/)
    .first()
    .waitFor();
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
