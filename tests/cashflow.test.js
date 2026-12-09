const test = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("./load-app");

const app = loadApp("2026-12-09T12:00:00");

test("monthlyCashflow: somma depositi e prelievi per mese, dal più recente", () => {
    const rows = app.monthlyCashflow({ movements: [
        { id: 1, type: "deposit", amount: 300, transfer: true, date: "2026-10-01T09:00:00" },
        { id: 2, type: "deposit", amount: 100, date: "2026-10-03T09:00:00" },
        { id: 3, type: "day", balance: 520, deposit: 50, withdraw: 20, date: "2026-10-20T20:00:00" },
        { id: 4, type: "day", balance: 530, deposit: 0, withdraw: 0, date: "2026-11-02T20:00:00" },
        { id: 5, type: "withdraw", amount: 80.1, date: "2026-12-01T10:00:00" },
        { id: 6, type: "withdraw", amount: 19.9, date: "2026-12-05T10:00:00" },
        { id: 7, type: "deposit", amount: 40, date: "2025-12-31T23:00:00" }
    ] });
    assert.deepEqual(JSON.parse(JSON.stringify(rows)), [
        { month: "2026-12", deposits: 0, withdrawals: 100, net: 100 },
        { month: "2026-10", deposits: 150, withdrawals: 20, net: -130 },
        { month: "2025-12", deposits: 40, withdrawals: 0, net: -40 }
    ]);
});

test("monthlyCashflow: progetto senza movimenti", () => {
    assert.deepEqual(app.monthlyCashflow({}), []);
});
