import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { SelfStatementPage } from '../pages/selfstatement.pom';
import { saveSelfStatementCsv, todayDate } from '../utils/csv';
import { CUSTOMER_PHONE, loadAgent } from '../utils/testData';

// The tests depend on each other, so a failure skips the rest of the file
test.describe.configure({ mode: 'serial' });

// Uses the Agent session saved by the last login in passwordReset.spec.ts (the new password)
test.use({ storageState: 'session/newAgent.json' });

test('Verify the Self Statement contains the expected transaction data.', { tag: '@smoke' }, async ({ page }) => {
    const agent = loadAgent();
    const statementPage = new SelfStatementPage(page);

    await statementPage.goto();
    const { headers, rows } = await statementPage.readTable();

    expect(headers).toEqual(['Transaction ID', 'Sender Account', 'Receiver Account', 'Type', 'Debit', 'Credit', 'Balance', 'Date']);

    // The Agent has exactly two transactions: the deposit from System and the cash in to the customer
    expect(rows).toHaveLength(2);

    const deposit = rows.find(row => row[0] === agent.depositTxnId)!;
    expect(deposit.slice(1, 7)).toEqual(['SYSTEM', agent.phone, 'Top-up from SYSTEM', '-', '2000.00', '2000.00']);

    const cashIn = rows.find(row => row[0] === agent.cashInTxnId)!;
    expect(cashIn.slice(1, 5)).toEqual([agent.phone, CUSTOMER_PHONE, 'Deposit Commission', '500.00']);
    // The last balance is the balance after the cash in
    expect(cashIn[6]).toBe(agent.balanceAfterCashIn!.toFixed(2));
});

test('Verify the Self Statement data is successfully saved into the required CSV file.', { tag: '@smoke' }, async ({ page }) => {
    const agent = loadAgent();
    const statementPage = new SelfStatementPage(page);

    await statementPage.goto();
    const { headers, rows } = await statementPage.readTable();
    const file = saveSelfStatementCsv(headers, rows);

    // The file name is self_statement_<today>.csv, e.g. self_statement_2026-10-02.csv
    expect(path.basename(file)).toBe(`self_statement_${todayDate()}.csv`);
    expect(fs.existsSync(file)).toBe(true);

    // The file holds the header and every row of the table
    const lines = fs.readFileSync(file, 'utf8').trim().split('\n');
    expect(lines[0]).toBe(headers.join(','));
    expect(lines).toHaveLength(rows.length + 1);
    expect(lines.join('\n')).toContain(agent.depositTxnId);
    expect(lines.join('\n')).toContain(agent.cashInTxnId);
});
