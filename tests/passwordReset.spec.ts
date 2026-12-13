import { test, expect } from '@playwright/test';
import { ChangePasswordPage } from '../pages/changepassword.pom';
import { LoginPage } from '../pages/login.pom';
import { ProfilePage } from '../pages/profile.pom';
import { loginAndSaveSession } from '../utils/auth';
import { loadAgent, updateAgent } from '../utils/testData';

const newPassword = '5678';

// The tests depend on each other, so a failure skips the rest of the file
test.describe.configure({ mode: 'serial' });

// Uses the Agent session saved by agentTransaction.spec.ts, so no new login is needed
test.describe('the Agent resets the password', () => {
    test.use({ storageState: 'session/newAgent.json' });

    test('Negative: different passwords are rejected', async ({ page }) => {
        const changePasswordPage = new ChangePasswordPage(page);

        await changePasswordPage.goto();
        await changePasswordPage.changePassword(newPassword, '9999');

        await expect(changePasswordPage.alertMessage).toHaveText('Passwords do not match');
    });

    test('Negative: a password shorter than 4 characters is rejected', async ({ page }) => {
        const changePasswordPage = new ChangePasswordPage(page);

        await changePasswordPage.goto();
        await changePasswordPage.changePassword('12');

        await expect(changePasswordPage.alertMessage).toHaveText('Password must be at least 4 characters long');
    });

    test('Verify Agent password reset works successfully.', { tag: '@smoke' }, async ({ page }) => {
        const changePasswordPage = new ChangePasswordPage(page);

        await changePasswordPage.goto();
        await changePasswordPage.changePassword(newPassword);

        await expect(changePasswordPage.alertMessage).toHaveText('Password changed successfully!');
        updateAgent({ newPassword });
    });

    test('Verify Agent logout works successfully.', { tag: '@smoke' }, async ({ page }) => {
        const profilePage = new ProfilePage(page);

        await profilePage.goto();
        await profilePage.logout();

        await expect(page).toHaveURL('/login');
        // A protected page sends a logged-out visitor back to the login page
        await profilePage.goto();
        await expect(page).toHaveURL('/login');
    });
});

// A new browser without a session, like a visitor who is logged out
test('Verify login with the old password fails after password reset.', async ({ page }) => {
    const agent = loadAgent();
    const loginPage = new LoginPage(page);

    await loginPage.goto();
    await loginPage.login(agent.email, agent.password);

    await expect(loginPage.errorAlert).toHaveText('Login failed. Please input correct email/phone number or password.');
    await expect(loginPage.otpInput).toBeHidden();
    await expect(page).toHaveURL('/login');
});

// The new password sends an OTP mail, so the timeout is raised
test('Verify login with the new password succeeds.', { tag: '@smoke' }, async ({ page }) => {
    test.setTimeout(90_000);
    const agent = loadAgent();

    await loginAndSaveSession(page, { emailOrPhone: agent.email, password: agent.newPassword! }, 'session/newAgent.json');
});
