const test = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("./load-app");

const app = loadApp("2026-10-15T12:00:00");

function project(movements) {
    return { id: 1, name: "Ore", capital: 500, goal: 1000, endDate: "2026-12-31", status: "active", createdAt: "2026-10-01T00:00:00", movements };
}

test("workHoursLabel: minuti, ore, mezz'ore e quarti", () => {
    assert.equal(app.workHoursLabel(5, 12), "25 minuti");
    assert.equal(app.workHoursLabel(-0.3, 12), "5 minuti");
    assert.equal(app.workHoursLabel(12, 12), "1 ora");
    assert.equal(app.workHoursLabel(18, 12), "1 ora e mezza");
    assert.equal(app.workHoursLabel(-36, 12), "3 ore");
    assert.equal(app.workHoursLabel(27, 12), "2 ore e un quarto");
    assert.equal(app.workHoursLabel(33, 12), "2 ore e tre quarti");
    assert.equal(app.workHoursLabel(-120, 12), "10 ore (più di una giornata di lavoro)");
    assert.equal(app.workHoursLabel(400, 12), "33 ore e un quarto (più di 4 giornate di lavoro)");
});

test("workHoursLabel: niente frase senza paga oraria o senza soldi", () => {
    assert.equal(app.workHoursLabel(10, 0), null);
    assert.equal(app.workHoursLabel(0, 12), null);
});

test("workHoursSentence: guadagno e perdita, con invito a fermarsi", () => {
    const g = app.workHoursSentence(18, 12, true);
    assert.equal(g.tone, "gain");
    assert.equal(g.text, "⏱️ Oggi hai guadagnato 1 ora e mezza di lavoro.");
    const l = app.workHoursSentence(-36, 12, true);
    assert.equal(l.tone, "loss");
    assert.equal(l.text, "⏱️ Oggi hai perso 3 ore di lavoro.");
    assert.match(l.hint, /Fermati/);
    assert.equal(app.workHoursSentence(-36, 12, false).text, "⏱️ Quel giorno hai perso 3 ore di lavoro.");
    assert.equal(app.workHoursSentence(-120, 12, true).text, "⏱️ Oggi hai perso 10 ore (più di una giornata di lavoro).");
});

test("previewNewDayReport: vinto/perso di oggi compreso il resoconto non ancora salvato", () => {
    const p = project([
        { id: 1, type: "deposit", amount: 500, date: "2026-10-01T09:00:00" },
        { id: 2, type: "day", balance: 530, deposit: 0, withdraw: 0, date: "2026-10-14T20:00:00" },
        { id: 3, type: "day", balance: 520, deposit: 0, withdraw: 0, date: "2026-10-15T10:00:00" }
    ]);
    const pv = app.previewNewDayReport(p, { balance: "494", deposit: "", withdraw: "", date: "2026-10-15T11:30" });
    assert.equal(pv.isToday, true);
    assert.equal(pv.dayTotal, -36);
    assert.equal(p.movements.length, 3); // il progetto vero non cambia
    assert.equal(app.previewNewDayReport(p, { balance: "", date: "2026-10-15T11:30" }), null);
});

test("mergeRealLife: la paga oraria impostata per ultima vince, i totali si sommano come prima", () => {
    const base = { manualDeposits: 100, manualWithdrawals: 0, deletedDeposits: 0, deletedWithdrawals: 0, manualLog: [], hourlyWage: 0, hourlyWageAt: "" };
    const local = { ...base, manualDeposits: 150, hourlyWage: 11.8, hourlyWageAt: "2026-12-20T10:00:00.000Z" };
    const remote = { ...base, manualDeposits: 120, hourlyWage: 10, hourlyWageAt: "2026-12-19T10:00:00.000Z" };
    const m = JSON.parse(JSON.stringify(app.mergeRealLife(base, local, remote)));
    assert.equal(m.manualDeposits, 170);
    assert.equal(m.hourlyWage, 11.8);
    const m2 = JSON.parse(JSON.stringify(app.mergeRealLife(base, { ...local, hourlyWageAt: "2026-12-18T10:00:00.000Z" }, remote)));
    assert.equal(m2.hourlyWage, 10);
});

test("parseBackup: la paga oraria passa nel backup", () => {
    const text = JSON.stringify({ app: "andrea-suite", version: 1, projects: [], realLife: { manualDeposits: 0, hourlyWage: 11.8, hourlyWageAt: "2026-12-20T10:00:00.000Z" } });
    const b = app.parseBackup(text);
    assert.equal(b.realLife.hourlyWage, 11.8);
    assert.equal(b.realLife.hourlyWageAt, "2026-12-20T10:00:00.000Z");
});
