import { type Locator, type Page } from '@playwright/test';

// The profile page, and the user menu in the top bar that every logged-in page has
export class ProfilePage {
    readonly page: Page;
    readonly url = '/profile';

    readonly balanceInput: Locator;
    readonly userMenuButton: Locator;
    readonly changePasswordMenuItem: Locator;
    readonly logoutMenuItem: Locator;

    constructor(page: Page) {
        this.page = page;

        this.balanceInput = page.getByRole('textbox', { name: 'Current Balance (BDT)' });
        // The role text ("Agent") next to the avatar opens the menu
        this.userMenuButton = page.getByRole('banner').getByText('Agent', { exact: true });
        this.changePasswordMenuItem = page.getByRole('menuitem', { name: /Change Password/ });
        this.logoutMenuItem = page.getByRole('menuitem', { name: /Logout/ });
    }

    async goto() {
        await this.page.goto(this.url);
    }

    async logout() {
        await this.userMenuButton.click();
        await this.logoutMenuItem.click();
    }
}
