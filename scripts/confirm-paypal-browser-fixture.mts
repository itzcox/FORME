if (!process.env.DATABASE_URL?.includes("@127.0.0.1:55432/forme_paypal_browser")) throw new Error("Only the isolated browser fixture database is allowed.");
const { confirmPaypalPayment } = await import("../src/lib/paypal-me");
const { database } = await import("../src/lib/db");
const [id, reference] = process.argv.slice(2);
const order = await database().order.findUniqueOrThrow({ where: { id } });
if (order.customerName !== "TEST CUSTOMER") throw new Error("Only browser fixture orders are allowed.");
await confirmPaypalPayment(id, { reference, amount: 13075, currency: "USD", merchantUrl: "https://paypal.me/FixtureOnly", evidence: "ISOLATED BROWSER FIXTURE, no actual PayPal payment was made", verified: true }, "browser-test-fixture");
await database().$disconnect();
