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

test("cashflowFilter: periodi rapidi, anno e mese, date a scelta", () => {
    const today = new Date(2026, 11, 9); // mercoledì 9 dicembre 2026
    const days = ["2026-11-30", "2026-12-01", "2026-12-03", "2026-12-06", "2026-12-07", "2026-12-09", "2026-11-10", "2026-11-09", "2025-12-05"];
    const pick = f => days.filter(app.cashflowFilter(f, today));
    assert.deepEqual(pick({ period: "week" }), ["2026-12-07", "2026-12-09"]);
    assert.deepEqual(pick({ period: "lastWeek" }), ["2026-11-30", "2026-12-01", "2026-12-03", "2026-12-06"]);
    assert.deepEqual(pick({ period: "7" }), ["2026-12-03", "2026-12-06", "2026-12-07", "2026-12-09"]);
    assert.deepEqual(pick({ period: "30" }), ["2026-11-30", "2026-12-01", "2026-12-03", "2026-12-06", "2026-12-07", "2026-12-09", "2026-11-10"]);
    assert.deepEqual(pick({ period: "ym", year: "2026", month: "12" }), ["2026-12-01", "2026-12-03", "2026-12-06", "2026-12-07", "2026-12-09"]);
    assert.deepEqual(pick({ period: "ym", year: "", month: "12" }), ["2026-12-01", "2026-12-03", "2026-12-06", "2026-12-07", "2026-12-09", "2025-12-05"]);
    assert.deepEqual(pick({ period: "custom", from: "2026-12-06", to: "2026-12-01" }), ["2026-12-01", "2026-12-03", "2026-12-06"]);
    assert.equal(pick({ period: "custom", from: "", to: "" }).length, days.length);
});

test("periodResult: vinto e perso dai resoconti nel periodo", () => {
    const project = { capital: 0, movements: [
        { id: 1, type: "deposit", amount: 100, date: "2026-11-01T09:00:00" },
        { id: 2, type: "day", balance: 150, deposit: 0, withdraw: 0, date: "2026-11-20T20:00:00" }, // +50 (novembre)
        { id: 3, type: "day", balance: 170, deposit: 0, withdraw: 0, date: "2026-12-01T20:00:00" }, // +20
        { id: 4, type: "day", balance: 140, deposit: 0, withdraw: 0, date: "2026-12-02T20:00:00" }, // -30
        { id: 5, type: "day", balance: 200, deposit: 50, withdraw: 0, date: "2026-12-03T20:00:00" }, // +10 (il deposito non conta)
        { id: 6, type: "day", balance: 200, deposit: 0, withdraw: 0, date: "2026-12-04T20:00:00" }, // pari
        { id: 7, type: "day", balance: 190, deposit: 0, withdraw: 0, date: "2026-12-04T22:00:00" }  // stesso giorno: -10
    ] };
    const dec = app.periodResult(project, app.cashflowFilter({ period: "ym", year: "2026", month: "12" }));
    assert.deepEqual(JSON.parse(JSON.stringify(dec)), { won: 30, lost: 40, winDays: 2, lossDays: 2, evenDays: 0, result: -10 });
    const all = app.periodResult(project);
    assert.deepEqual(JSON.parse(JSON.stringify(all)), { won: 80, lost: 40, winDays: 3, lossDays: 2, evenDays: 0, result: 40 });
});

test("monthlyCashflow: filtro per operatore (Betfair, Betflag, non indicato)", () => {
    const project = { movements: [
        { id: 1, type: "deposit", amount: 500, operator: "betfair", date: "2026-12-18T20:12:00" },
        { id: 2, type: "withdraw", amount: 65, operator: "betfair", date: "2026-12-18T22:59:00" },
        { id: 3, type: "deposit", amount: 10, operator: "betflag", date: "2026-12-05T20:01:00" },
        { id: 4, type: "day", balance: 300, deposit: 0, withdraw: 69, operator: "betflag", date: "2026-12-18T23:11:00" },
        { id: 5, type: "withdraw", amount: 10, date: "2026-12-02T10:37:00" },
        { id: 6, type: "deposit", amount: 7, operator: "snai", date: "2026-12-02T10:00:00" }
    ] };
    const plain = rows => JSON.parse(JSON.stringify(rows));
    assert.deepEqual(plain(app.monthlyCashflow(project, null, "betfair")), [{ month: "2026-12", deposits: 500, withdrawals: 65, net: -435 }]);
    assert.deepEqual(plain(app.monthlyCashflow(project, null, "betflag")), [{ month: "2026-12", deposits: 10, withdrawals: 69, net: 59 }]);
    assert.deepEqual(plain(app.monthlyCashflow(project, null, "none")), [{ month: "2026-12", deposits: 7, withdrawals: 10, net: 3 }]);
    assert.deepEqual(plain(app.monthlyCashflow(project)), [{ month: "2026-12", deposits: 517, withdrawals: 144, net: -373 }]);
});

test("applyMovementEdit: cambia l'operatore e lo toglie dai resoconti senza depositi o prelievi", () => {
    const project = { capital: 100, createdAt: "2026-12-01T09:00:00", goal: 100, endDate: "2027-12-01", movements: [
        { id: 1, type: "deposit", amount: 100, date: "2026-12-01T09:00:00" },
        { id: 2, type: "day", balance: 90, deposit: 0, withdraw: 10, operator: "betfair", date: "2026-12-02T20:00:00" }
    ] };
    assert.equal(app.applyMovementEdit(project, 1, { date: "2026-12-01T09:00:00", amount: 100, operator: "betflag" }), "");
    assert.equal(project.movements[0].operator, "betflag");
    assert.equal(app.applyMovementEdit(project, 2, { date: "2026-12-02T20:00:00", balance: 90, deposit: 0, withdraw: 0, operator: "betfair" }), "");
    assert.equal(project.movements[1].operator, undefined);
});
