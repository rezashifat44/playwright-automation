import { test, expect } from '@playwright/test';
import { AdminUserPage } from '../pages/adminuser.pom';
import { AdminUserDetailPage } from '../pages/adminuserdetail.pom';
import { loginAndSaveSession } from '../utils/auth';
import { loadAgent } from '../utils/testData';

const admin = {
    emailOrPhone: 'admin@dmoney.com',
    password: '1234',
};

// The tests depend on each other, so a failure skips the rest of the file
test.describe.configure({ mode: 'serial' });

// The first test logs in and saves the session. The tests in the group below use it.
test('Verify Admin login is successful.', { tag: '@smoke' }, async ({ page }) => {
    await loginAndSaveSession(page, admin, 'session/admin.json', false);
});

test.describe('admin activates the new Agent', () => {
    test.use({ storageState: 'session/admin.json' });

    test('Verify the newly created Agent is initially inactive.', { tag: '@smoke' }, async ({ page }) => {
        const agent = loadAgent();
        const adminUserPage = new AdminUserPage(page);

        await adminUserPage.goto();
        await adminUserPage.searchByEmail(agent.email);

        // A new account is PENDING until an admin activates it
        await expect(adminUserPage.userRow(agent.email)).toContainText('PENDING');
    });

    test('Verify the newly created Agent appears in the Admin user list.', { tag: '@smoke' }, async ({ page }) => {
        const agent = loadAgent();
        const adminUserPage = new AdminUserPage(page);

        await adminUserPage.goto();
        await adminUserPage.searchByEmail(agent.email);

        const row = adminUserPage.userRow(agent.email);
        await expect(row).toBeVisible();
        await expect(row).toContainText(agent.name);
        await expect(row).toContainText(agent.phone);
        await expect(row).toContainText('Agent');
    });

    test('Verify Admin can activate the Agent.', { tag: '@smoke' }, async ({ page }) => {
        const agent = loadAgent();
        const adminUserPage = new AdminUserPage(page);
        const detailPage = new AdminUserDetailPage(page);

        await adminUserPage.goto();
        await adminUserPage.searchByEmail(agent.email);
        await adminUserPage.viewUser(agent.email);
        await expect(detailPage.statusBadge).toHaveText('PENDING');

        const status = await detailPage.changeStatus('Active');

        expect(status).toBe(200);
        await expect(detailPage.alertMessage).toHaveText('User updated successfully');
        await expect(detailPage.statusBadge).toHaveText('ACTIVE');
    });

    test('Verify the Agent remains active after page reload.', { tag: '@smoke' }, async ({ page }) => {
        const agent = loadAgent();
        const adminUserPage = new AdminUserPage(page);
        const detailPage = new AdminUserDetailPage(page);

        await adminUserPage.goto();
        await adminUserPage.searchByEmail(agent.email);
        await adminUserPage.viewUser(agent.email);
        await page.reload();

        await expect(detailPage.statusBadge).toHaveText('ACTIVE');
    });
});
