import { test, expect } from '@playwright/test';
import { AgentCashInPage } from '../pages/agentcashin.pom';
import { ProfilePage } from '../pages/profile.pom';
import { SelfStatementPage } from '../pages/selfstatement.pom';
import { loginAndSaveSession } from '../utils/auth';
import { CUSTOMER_PHONE, loadAgent, updateAgent } from '../utils/testData';

// The tests depend on each other, so a failure skips the rest of the file
test.describe.configure({ mode: 'serial' });

// The new Agent logs in with an OTP mail, so the timeout is raised
test('Verify the Agent can log in after activation.', { tag: '@smoke' }, async ({ page }) => {
    test.setTimeout(90_000);
    const agent = loadAgent();

    await loginAndSaveSession(page, { emailOrPhone: agent.email, password: agent.password }, 'session/newAgent.json');
});

test.describe('the new Agent makes a transaction', () => {
    test.use({ storageState: 'session/newAgent.json' });

    test('Verify the Agent balance is exactly 2000 Tk.', { tag: '@smoke' }, async ({ page }) => {
        const profilePage = new ProfilePage(page);

        await profilePage.goto();

        await expect(profilePage.balanceInput).toHaveValue('2000.00');
    });

    // Makes a real transaction on every run
    test('Verify the Agent can deposit 500 Tk to an existing Customer.', { tag: '@smoke' }, async ({ page }) => {
        const cashInPage = new AgentCashInPage(page);

        await cashInPage.goto();
        const { status, body } = await cashInPage.cashInAndGetResponse(CUSTOMER_PHONE, 500);

        expect(status).toBe(201);
        await expect(page.getByText('Deposit successful')).toBeVisible();
        await expect(cashInPage.transactionId).toHaveText(body.trnxId);
        // The Agent gets a commission, so the new balance is 2000 - 500 + commission
        expect(body.commission).toBeGreaterThan(0);
        expect(body.currentBalance).toBe(2000 - 500 + body.commission);

        updateAgent({ cashInTxnId: body.trnxId, balanceAfterCashIn: body.currentBalance });
    });

    test('Verify the Agent balance is updated correctly after the transaction.', { tag: '@smoke' }, async ({ page }) => {
        const agent = loadAgent();
        const profilePage = new ProfilePage(page);

        await profilePage.goto();

        await expect(profilePage.balanceInput).toHaveValue(agent.balanceAfterCashIn!.toFixed(2));
    });

    test("Verify the Customer deposit appears in the Agent's Self Statement.", { tag: '@smoke' }, async ({ page }) => {
        const agent = loadAgent();
        const statementPage = new SelfStatementPage(page);
        const txnId = agent.cashInTxnId!;

        await statementPage.goto();

        await expect(statementPage.rowOf(txnId)).toBeVisible();
        await expect(statementPage.cellOf(txnId, 2)).toHaveText(agent.phone);
        await expect(statementPage.cellOf(txnId, 3)).toHaveText(CUSTOMER_PHONE);
        await expect(statementPage.cellOf(txnId, 5)).toHaveText('500.00');
        await expect(statementPage.cellOf(txnId, 7)).toHaveText(agent.balanceAfterCashIn!.toFixed(2));
    });

    test('Negative: Agent cannot cash in more than the allowed amount', async ({ page }) => {
        const cashInPage = new AgentCashInPage(page);

        await cashInPage.goto();
        await cashInPage.cashIn(CUSTOMER_PHONE, 999999);

        await expect(cashInPage.errorAlert).toHaveText('Minimum deposit amount is 10 tk and maximum deposit amount is 10000 tk');
        await expect(cashInPage.transactionId).toBeHidden();
    });
});
