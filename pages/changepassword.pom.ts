import { type Locator, type Page } from '@playwright/test';

export class ChangePasswordPage {
    readonly page: Page;
    readonly url = '/change-password';

    readonly newPasswordInput: Locator;
    readonly confirmPasswordInput: Locator;
    readonly changePasswordButton: Locator;
    readonly alertMessage: Locator;

    constructor(page: Page) {
        this.page = page;

        this.newPasswordInput = page.getByRole('textbox', { name: 'New Password', exact: true });
        this.confirmPasswordInput = page.getByRole('textbox', { name: 'Confirm New Password' });
        this.changePasswordButton = page.getByRole('button', { name: 'Change Password' });
        // The page always contains an empty alert (route announcer), so keep only the one with text
        this.alertMessage = page.getByRole('alert').filter({ hasText: /\S/ });
    }

    async goto() {
        await this.page.goto(this.url);
    }

    async changePassword(newPassword: string, confirmPassword = newPassword) {
        await this.newPasswordInput.fill(newPassword);
        await this.confirmPasswordInput.fill(confirmPassword);
        await this.changePasswordButton.click();
    }
}
