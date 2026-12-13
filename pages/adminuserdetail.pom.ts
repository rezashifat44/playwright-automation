import { type Locator, type Page } from '@playwright/test';

export type AccountStatus = 'Pending' | 'Active' | 'Suspended';

// The page that opens from View in the admin user list, /admin/users/<id>
export class AdminUserDetailPage {
    readonly page: Page;

    readonly statusBadge: Locator;
    readonly editUserButton: Locator;
    readonly statusDropdown: Locator;
    readonly saveChangesButton: Locator;
    readonly alertMessage: Locator;

    constructor(page: Page) {
        this.page = page;

        // The badge under "Account Status" shows PENDING, ACTIVE or SUSPENDED
        this.statusBadge = page.getByText(/^(PENDING|ACTIVE|SUSPENDED)$/);
        this.editUserButton = page.getByRole('button', { name: 'Edit User' });
        // The status is the last dropdown (the role dropdown is before it)
        this.statusDropdown = page.getByRole('combobox').last();
        this.saveChangesButton = page.getByRole('button', { name: 'Save Changes' });
        // The page always contains an empty alert (route announcer), so keep only the one with text
        this.alertMessage = page.getByRole('alert').filter({ hasText: /\S/ });
    }

    // Changes the account status and returns the status of the save request
    async changeStatus(status: AccountStatus) {
        await this.editUserButton.click();
        await this.statusDropdown.click();
        await this.page.getByRole('option', { name: status, exact: true }).click();
        const responsePromise = this.page.waitForResponse(
            response => response.url().includes('/user/') && ['PUT', 'PATCH', 'POST'].includes(response.request().method())
        );
        await this.saveChangesButton.click();
        return (await responsePromise).status();
    }
}
