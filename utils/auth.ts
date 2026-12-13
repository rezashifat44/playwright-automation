import fs from 'fs';
import { expect, type Page } from '@playwright/test';
import { LoginPage } from '../pages/login.pom';
import { extractOTP, getLatestOtpMailId } from './readMail';

export type Credentials = {
    emailOrPhone: string;
    password: string;
};

// Logs in, enters the OTP when the portal asks for one, and saves the session to sessionFile.
// Pass usesOtp = false for accounts without OTP (admin, system): Gmail is not used for them at all.
export async function loginAndSaveSession(page: Page, user: Credentials, sessionFile: string, usesOtp = true) {
    const loginPage = new LoginPage(page);

    // Removes the session of an earlier run, so that a failed login can never leave an old session in use
    fs.rmSync(sessionFile, { force: true });

    await loginPage.goto();

    // Newest OTP mail before the click, so only a mail that arrives after this login is accepted
    const previousMailId = usesOtp ? await getLatestOtpMailId() : undefined;
    await loginPage.login(user.emailOrPhone, user.password);

    // Waits for whichever comes first: the OTP screen, or a direct login without OTP
    const otpRequired = await Promise.race([
        loginPage.otpInput.waitFor().then(() => true),
        page.waitForURL('/profile').then(() => false),
    ]);

    if (otpRequired) {
        const otp = await extractOTP(previousMailId);
        await loginPage.verifyOtp(otp);
    }

    // A successful login lands on the profile page
    await expect(page).toHaveURL('/profile');

    // Saves the cookies and localStorage of the logged-in session
    await page.context().storageState({ path: sessionFile });
}
