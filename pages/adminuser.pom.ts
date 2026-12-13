import { type Locator, type Page } from '@playwright/test';

export class AdminUserPage {
    readonly page: Page;
    readonly url = '/admin/users';

    readonly searchTypeDropdown: Locator;
    readonly searchButton: Locator;

    constructor(page: Page) {
        this.page = page;

        // The dropdown has no accessible name, so it is found by its visible label
        const formControl = page.locator('.MuiFormControl-root');
        this.searchTypeDropdown = formControl.filter({ hasText: 'Search Type' }).getByRole('combobox');
        this.searchButton = page.getByRole('button', { name: 'Search', exact: true });
    }

    async goto() {
        await this.page.goto(this.url);
    }

    // Finds one user by email. The table then shows only that user.
    async searchByEmail(email: string) {
        await this.searchTypeDropdown.click();
        await this.page.getByRole('option', { name: 'Search by Email' }).click();
        await this.page.getByRole('textbox', { name: 'Enter Email' }).fill(email);
        const responsePromise = this.page.waitForResponse(
            response => response.url().includes('/user/search/email/') && response.request().method() === 'GET'
        );
        await this.searchButton.click();
        await responsePromise;
    }

    // The table row of one user
    userRow(email: string): Locator {
        return this.page.getByRole('row').filter({ hasText: email });
    }

    // Opens the detail page of one user from the list
    async viewUser(email: string) {
        await this.userRow(email).getByRole('button', { name: 'View' }).click();
        await this.page.waitForURL(/\/admin\/users\/\d+$/);
    }
}
