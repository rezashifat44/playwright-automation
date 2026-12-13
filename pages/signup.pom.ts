import { type Locator, type Page } from '@playwright/test';

export type Role = 'Customer' | 'Agent' | 'Merchant';

export type SignUpDetails = {
    name: string;
    email: string;
    password: string;
    phone: string;
    nid: string;
    role: Role;
};

export class SignUpPage {
    readonly page: Page;
    readonly url = '/register';

    readonly fullNameInput: Locator;
    readonly emailInput: Locator;
    readonly passwordInput: Locator;
    readonly phoneInput: Locator;
    readonly nidInput: Locator;
    readonly roleDropdown: Locator;
    readonly createAccountButton: Locator;
    readonly alertMessage: Locator;

    // Links on the home page
    readonly homeSignUpLink: Locator;

    constructor(page: Page) {
        this.page = page;

        this.fullNameInput = page.getByRole('textbox', { name: 'Full Name' });
        this.emailInput = page.getByRole('textbox', { name: 'Email Address' });
        this.passwordInput = page.getByRole('textbox', { name: 'Password' });
        this.phoneInput = page.getByRole('textbox', { name: 'Phone Number' });
        this.nidInput = page.getByRole('textbox', { name: 'National ID (NID)' });
        this.roleDropdown = page.getByRole('combobox');
        this.createAccountButton = page.getByRole('button', { name: 'Create Account →' });
        // The page always contains an empty alert (route announcer), so keep only the one with text
        this.alertMessage = page.getByRole('alert').filter({ hasText: /\S/ });

        // The home page has several Sign Up links, so take the one in the header
        this.homeSignUpLink = page.getByRole('link', { name: 'Sign Up', exact: true }).first();
    }

    // Opens the home page and clicks Sign Up, like a real visitor
    async openFromHome() {
        await this.page.goto('/');
        await this.homeSignUpLink.click();
    }

    async fillForm(details: SignUpDetails) {
        await this.fullNameInput.fill(details.name);
        await this.emailInput.fill(details.email);
        await this.passwordInput.fill(details.password);
        await this.phoneInput.fill(details.phone);
        await this.nidInput.fill(details.nid);
        await this.roleDropdown.click();
        // The options have an emoji in front of the role name, e.g. "🏪 Agent"
        await this.page.getByRole('option', { name: details.role }).click();
    }

    // Returns the user that the register API sent back
    async register(details: SignUpDetails) {
        await this.fillForm(details);
        const responsePromise = this.page.waitForResponse(
            response => response.url().includes('/user/register') && response.request().method() === 'POST'
        );
        await this.createAccountButton.click();
        const response = await responsePromise;
        return { status: response.status(), body: await response.json() };
    }
}
