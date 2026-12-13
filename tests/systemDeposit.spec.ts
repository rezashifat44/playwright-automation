import { test, expect } from '@playwright/test';
import { AgentCashInPage } from '../pages/agentcashin.pom';
import { AdminTransactionsPage } from '../pages/admintransactions.pom';
import { loginAndSaveSession } from '../utils/auth';
import { loadAgent, updateAgent } from '../utils/testData';

const system = {
    emailOrPhone: 'system@dmoney.com',
    password: '1234',
};

// The tests depend on each other, so a failure skips the rest of the file
test.describe.configure({ mode: 'serial' });

// The first test logs in and saves the session. The tests in the group below use it.
test('Verify System login is successful.', { tag: '@smoke' }, async ({ page }) => {
    await loginAndSaveSession(page, system, 'session/system.json', false);
});

test.describe('system deposits to the new Agent', () => {
    test.use({ storageState: 'session/system.json' });

    // Makes a real transaction on every run
    test('Verify System can deposit 2000 Tk to the Agent.', { tag: '@smoke' }, async ({ page }) => {
        const agent = loadAgent();
        const cashInPage = new AgentCashInPage(page);

        await cashInPage.goto();
        const { status, body } = await cashInPage.cashInAndGetResponse(agent.phone, 2000);

        expect(status).toBe(201);
        expect(body.amount).toBe(2000);
        // The Agent started with 0, so the balance is exactly the deposit
        expect(body.agentBalance).toBe(2000);
        await expect(page.getByText('SYSTEM deposit to Agent successful')).toBeVisible();
        await expect(cashInPage.transactionId).toHaveText(body.trnxId);

        // The next tests look for this transaction
        updateAgent({ depositTxnId: body.trnxId });
    });

    test('Negative: System cannot deposit to an account that does not exist', async ({ page }) => {
        const cashInPage = new AgentCashInPage(page);

        await cashInPage.goto();
        await cashInPage.cashIn('01000000001', 2000);

        await expect(cashInPage.errorAlert).toHaveText('To Account does not exist');
        await expect(cashInPage.transactionId).toBeHidden();
    });
});

// The System statement has a new row on every run and shows only 20 per page, so the new deposit is
// checked in the statement of the new Agent instead, through the admin lookup (admin session from agentActivation.spec.ts)
test.describe('the admin checks the deposit record', () => {
    test.use({ storageState: 'session/admin.json' });

    test('Verify the System deposit creates the correct transaction record.', { tag: '@smoke' }, async ({ page }) => {
        const agent = loadAgent();
        const transactionsPage = new AdminTransactionsPage(page);
        const txnId = agent.depositTxnId!;

        await transactionsPage.goto();
        await transactionsPage.lookup(agent.phone);

        await expect(transactionsPage.rowOf(txnId)).toBeVisible();
        await expect(transactionsPage.cellOf(txnId, 2)).toHaveText('SYSTEM');
        await expect(transactionsPage.cellOf(txnId, 3)).toHaveText(agent.phone);
        await expect(transactionsPage.cellOf(txnId, 4)).toHaveText('Top-up from SYSTEM');
        await expect(transactionsPage.cellOf(txnId, 6)).toHaveText('2000.00');
        await expect(transactionsPage.cellOf(txnId, 7)).toHaveText('2000.00');
    });
});
