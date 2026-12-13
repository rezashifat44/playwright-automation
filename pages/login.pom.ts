import { type Locator, type Page } from '@playwright/test';

export class LoginPage {
    readonly page: Page;
    readonly url = '/login';

    // Login screen
    readonly emailOrPhoneInput: Locator;
    readonly passwordInput: Locator;
    readonly loginButton: Locator;
    readonly errorAlert: Locator;

    // OTP screen
    readonly otpScreenTitle: Locator;
    readonly otpSentMessage: Locator;
    readonly otpInput: Locator;
    readonly verifyOtpButton: Locator;

    constructor(page: Page) {
        this.page = page;

        this.emailOrPhoneInput = page.getByRole('textbox', { name: 'Email or Phone Number' });
        this.passwordInput = page.getByRole('textbox', { name: 'Password' });
        this.loginButton = page.getByRole('button', { name: 'Login →' });
        // The page always contains an empty alert (route announcer), so keep only the one with text
        this.errorAlert = page.getByRole('alert').filter({ hasText: /\S/ });

        this.otpScreenTitle = page.getByText('Verify Your Identity');
        this.otpSentMessage = page.getByText('OTP sent to your registered email address');
        this.otpInput = page.getByRole('textbox', { name: 'Enter 4-Digit OTP' });
        this.verifyOtpButton = page.getByRole('button', { name: 'Verify OTP →' });
    }

    async goto() {
        await this.page.goto(this.url);
    }

    async login(emailOrPhone: string, password: string) {
        await this.emailOrPhoneInput.fill(emailOrPhone);
        await this.passwordInput.fill(password);
        await this.loginButton.click();
    }

    async verifyOtp(otp: string) {
        await this.otpInput.fill(otp);
        await this.verifyOtpButton.click();
    }
}
