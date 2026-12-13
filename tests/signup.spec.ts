import { test, expect } from '@playwright/test';
import { SignUpPage, type SignUpDetails } from '../pages/signup.pom';
import { saveAgent, uniqueEmail } from '../utils/testData';

// A new Agent on every run. The phone and NID come from the clock, so they are never used twice.
function newAgentDetails(): SignUpDetails {
    const stamp = String(Date.now());
    return {
        name: `QA Agent ${stamp}`,
        email: uniqueEmail(),
        password: '1234',
        phone: `01${stamp.slice(-9)}`,
        nid: stamp.slice(-10),
        role: 'Agent',
    };
}

test('Verify Agent registration is successful.', { tag: '@smoke' }, async ({ page }) => {
    const signUpPage = new SignUpPage(page);
    const agent = newAgentDetails();

    await signUpPage.openFromHome();
    await expect(page).toHaveURL('/register');

    const { status, body } = await signUpPage.register(agent);

    expect(status).toBe(201);
    await expect(signUpPage.alertMessage).toHaveText('Registration successful. Your account is pending approval by an admin.');
    expect(body.user.role).toBe('Agent');
    expect(body.user.email).toBe(agent.email);

    // The next specs use this Agent
    saveAgent({ name: agent.name, email: agent.email, phone: agent.phone, password: agent.password });
});

test('Negative: registration with empty fields fails', async ({ page }) => {
    const signUpPage = new SignUpPage(page);

    await signUpPage.openFromHome();
    await signUpPage.createAccountButton.click();

    await expect(signUpPage.alertMessage).toHaveText('All fields are required.');
    await expect(page).toHaveURL('/register');
});

test('Negative: registration with a non-Gmail address fails', async ({ page }) => {
    const signUpPage = new SignUpPage(page);
    const agent = { ...newAgentDetails(), email: 'agent@example.com' };

    await signUpPage.openFromHome();
    // The form rejects the address itself, so no register request is sent
    await signUpPage.fillForm(agent);
    await signUpPage.createAccountButton.click();

    await expect(signUpPage.alertMessage).toHaveText('Only Gmail addresses (@gmail.com) are allowed for registration.');
    await expect(page).toHaveURL('/register');
});
