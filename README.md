# dMoney UI Automation

End-to-end UI automation of the [dMoney portal](https://dmoneyportal.roadtocareer.net) with [Playwright](https://playwright.dev) and TypeScript. The code follows the Page Object Model. dMoney is a practice platform for mobile financial services.

> **WARNING:** The tests change data on the live portal. One full run does these actions:
>
> - It registers a new Agent, and the admin activates it.
> - The System account deposits 2000 Tk to the new Agent.
> - The Agent cashes in 500 Tk to an existing customer.
> - It sends 2 OTP emails (the Agent logs in twice: once after the activation, and once with the new password).
>
> Use test accounts only.

## Contents

- [Task guideline](#task-guideline)
- [Test cases (Google Sheet)](#test-cases-google-sheet)
- [Setup](#setup)
- [Run the tests](#run-the-tests)
- [Results](#results)
- [Video of the automation](#video-of-the-automation)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Observations on the portal](#observations-on-the-portal)
- [Troubleshooting](#troubleshooting)

## Task guideline

**Topic:** UI Automation. Automate the following user journey with Playwright. The code must follow the Page Object Model (POM).

**Application URL:** https://dmoneyportal.roadtocareer.net

### Scenario

1. Open the dMoney portal.
2. Go to the Sign Up page.
3. Register a new user with the **Agent** role.
4. Log in as Admin (`admin@dmoney.com` / `1234`).
5. Find the new Agent and activate the account.
6. Log in as System (`system@dmoney.com` / `1234`).
7. Deposit 2000 Tk to the new Agent account.
8. Log in as the new Agent.
9. Verify that the Agent balance is 2000 Tk.
10. Deposit 500 Tk from the Agent account to any existing Customer.
11. Verify that the transaction is successful.
12. Reset the Agent password.
13. Verify that the Agent cannot log in with the old password.
14. Log in with the new password.
15. Open the **Self Statement** page.
16. Extract all the data of the Self Statement table.
17. Save the data in a CSV file named `self_statement_<todays_date>.csv`, for example `self_statement_2026-10-02.csv`.

### Required test coverage and where it is tested

Every item is a test with exactly this name. The IDs are the IDs in the [test cases](docs/test-cases.csv).

| # | Test (exact name) | Test ID | Spec file |
|---|---|---|---|
| 1 | Verify Agent registration is successful. | TC-01 | `signup.spec.ts` |
| 2 | Verify the newly created Agent is initially inactive. | TC-05 | `agentActivation.spec.ts` |
| 3 | Verify Admin login is successful. | TC-04 | `agentActivation.spec.ts` |
| 4 | Verify the newly created Agent appears in the Admin user list. | TC-06 | `agentActivation.spec.ts` |
| 5 | Verify Admin can activate the Agent. | TC-07 | `agentActivation.spec.ts` |
| 6 | Verify the Agent remains active after page reload. | TC-08 | `agentActivation.spec.ts` |
| 7 | Verify System login is successful. | TC-09 | `systemDeposit.spec.ts` |
| 8 | Verify System can deposit 2000 Tk to the Agent. | TC-10 | `systemDeposit.spec.ts` |
| 9 | Verify the System deposit creates the correct transaction record. | TC-12 | `systemDeposit.spec.ts` |
| 10 | Verify the Agent can log in after activation. | TC-13 | `agentTransaction.spec.ts` |
| 11 | Verify the Agent balance is exactly 2000 Tk. | TC-14 | `agentTransaction.spec.ts` |
| 12 | Verify the Agent can deposit 500 Tk to an existing Customer. | TC-15 | `agentTransaction.spec.ts` |
| 13 | Verify the Agent balance is updated correctly after the transaction. | TC-16 | `agentTransaction.spec.ts` |
| 14 | Verify the Customer deposit appears in the Agent's Self Statement. | TC-17 | `agentTransaction.spec.ts` |
| 15 | Verify Agent logout works successfully. | TC-22 | `passwordReset.spec.ts` |
| 16 | Verify Agent password reset works successfully. | TC-21 | `passwordReset.spec.ts` |
| 17 | Verify login with the old password fails after password reset. | TC-23 | `passwordReset.spec.ts` |
| 18 | Verify login with the new password succeeds. | TC-24 | `passwordReset.spec.ts` |
| 19 | Verify the Self Statement contains the expected transaction data. | TC-25 | `selfStatement.spec.ts` |
| 20 | Verify the Self Statement data is successfully saved into the required CSV file. | TC-26 | `selfStatement.spec.ts` |

There are 26 tests. The 20 above, and 6 more negative tests whose names start with "Negative:" (empty sign up, non-Gmail sign up, System deposit to an unknown account, Agent cash in over the limit, different passwords, a password that is too short). The tests run in the order of the table above. Each spec file starts only after the one before it passes.

### Submission checklist

| Item | Where |
|---|---|
| At least one negative test | 7 negative tests, in [docs/test-cases.csv](docs/test-cases.csv) |
| Test cases in a Google Sheet | [Test cases](#test-cases-google-sheet) |
| Video of the headed run | [Video](#video-of-the-automation) |
| Regression Test Result screenshot | [Results](#results) |
| Smoke suite of the positive tests | `npm run test:smoke` (19 tests) |
| Smoke Test Result screenshot | [Results](#results) |
| `.gitignore` and an organized README | [.gitignore](.gitignore), this file |
| Repo URL | https://github.com/rezashifat44/playwright-automation |

## Test cases (Google Sheet)

**Google Sheet:** [Test cases (Google Sheet)](https://docs.google.com/spreadsheets/d/16vi3fB2OFUju3T0_EYbfa0cx7F5V6Ea0Cmv_LbDWo-8/edit?usp=drive_link)

The same table is in [docs/test-cases.csv](docs/test-cases.csv). In Google Sheets, use **File > Import > Upload** to load it. The columns are ID, Test Title, Priority, Expected Result, Test steps, Test Data, Actual Result and Status. The Actual Result and the Status come from the last full run (26 of 26 passed). Update them after a run with a different result.

## Setup

### Requirements

- Node.js (a current LTS release) and npm
- Google Chrome or Chromium (the install step below gets Chromium)
- Access to the Gmail mailbox that receives the OTP emails
- Access to the dMoney portal

### 1. Install

```bash
npm install
npx playwright install chromium
```

### 2. Create the `.env` file

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

On Windows PowerShell: `Copy-Item .env.example .env`

### 3. Get a Gmail access token

The Agent login sends an OTP by email. The tests read it through the Gmail API, so they need an access token for the mailbox that receives these emails.

1. Open the [Google OAuth 2.0 Playground](https://developers.google.com/oauthplayground).
2. Select the scope `https://www.googleapis.com/auth/gmail.readonly`.
3. Click **Authorize APIs**, and sign in with the mailbox that receives the OTP emails.
4. Click **Exchange authorization code for tokens**, and copy the access token.
5. Put the token in `.env`. Do not add the word `Bearer`.

   ```
   GMAIL_API_TOKEN=<gmail_access_token>
   ```

**NOTE:** The access token expires after about 1 hour. Get a new token before a run, and again when a test fails with `The Gmail token is expired or wrong (401)`.

**NOTE:** The new Agent signs up with the address `r02.shifat+<timestamp>@gmail.com`. The part after `+` is an alias, so the OTP email arrives in the `r02.shifat@gmail.com` mailbox. To use another mailbox, change the base name in `uniqueEmail()` in [utils/testData.ts](utils/testData.ts).

**CAUTION:** The `.env` file and the `session/` folder contain secrets. Git ignores them. Do not commit them.

### Accounts and data

| Data | Value | Where to change it |
|---|---|---|
| Admin | `admin@dmoney.com` / `1234` | [tests/agentActivation.spec.ts](tests/agentActivation.spec.ts) |
| System | `system@dmoney.com` / `1234` | [tests/systemDeposit.spec.ts](tests/systemDeposit.spec.ts) |
| Customer for the 500 Tk cash in | `01870167115` | `CUSTOMER_PHONE` in [utils/testData.ts](utils/testData.ts) |
| New Agent | Created on every run | [tests/signup.spec.ts](tests/signup.spec.ts) |
| New password of the Agent | `5678` | [tests/passwordReset.spec.ts](tests/passwordReset.spec.ts) |

**IMPORTANT:** The customer account has a limit. Every run adds 500 Tk to its balance. When the balance is too high, the portal refuses the deposit with "Limit exceeded. You cannot deposit any more to this account." Then the test `Verify the Agent can deposit 500 Tk to an existing Customer.` fails and the tests after it are skipped. Set `CUSTOMER_PHONE` to another **active** customer with a low balance. You can find customers in the admin **User List**, and the balance in **Transaction List > Transaction Lookup**.

## Run the tests

| Goal | Command |
|---|---|
| Regression suite (all 26 tests) | `npm test` |
| Smoke suite (19 positive tests) | `npm run test:smoke` |
| Open the last HTML report | `npx playwright show-report` |

The browser window is visible during a run (`headless: false` in [playwright.config.ts](playwright.config.ts)). A full run takes about 1 to 2 minutes.

**NOTE:** In PowerShell, you must put quotes around `"@smoke"` when you type the grep option by hand.

### Run one spec file

The specs depend on each other, because the later ones use the Agent that the first one creates. To run one spec, Playwright also runs all the specs before it:

```bash
npx playwright test --project=passwordReset
```

To run only one spec, add `--no-deps`. The earlier specs must have run before, so that `data/agent.json` and the `session/` files exist and are valid (a session lasts 1 hour):

```bash
npx playwright test --project=selfStatement --no-deps
```

### Slow pace for a video

To slow every action for a viewer, remove the two slashes in front of this line in [playwright.config.ts](playwright.config.ts), then run `npm test`:

```ts
// launchOptions: { slowMo: 700 },
```

It waits 700 ms after every action. Put the slashes back for a normal run.

## Results

### Regression test result

All 26 tests.

![Regression test result](docs/images/regression-test-result.png)

### Smoke test result

The 19 positive tests.

![Smoke test result](docs/images/smoke-test-result.png)

### Generated output

The Self Statement is saved in `output/self_statement_<date>.csv`, for example:

```
Transaction ID,Sender Account,Receiver Account,Type,Debit,Credit,Balance,Date
TXN6BF6OKU9AM,SYSTEM,01117456738,Top-up from SYSTEM,-,2000.00,2000.00,"13/12/2026, 00:17:59"
TXN54E1TRACQN,01117456738,01870167115,Deposit Commission,500.00,12.50,1512.50,"13/12/2026, 00:18:15"
```

## Video of the automation

**Video:** [Watch the video](https://drive.google.com/file/d/11rotv0yov8m3lTXn1n95kef12jOtuzoI/view?usp=sharing)

## How it works

### Sessions and shared data

- Each stage logs in once and saves the session to `session/<name>.json`. The later tests in the same file load it, so they do not log in again. A login first deletes the old session file, so a failed login can never leave an old session in use.
- The new Agent (name, email, phone, passwords and transaction IDs) is saved to `data/agent.json`. The next spec files read it.
- The Self Statement CSV is saved in `output/`.
- A spec whose tests depend on each other runs in serial mode. When one test fails, the rest of that file is skipped.

### Login and OTP

1. For an account with OTP, the test saves the ID of the newest OTP email in Gmail before it clicks Login.
2. The test enters the account and the password.
3. If the portal shows the OTP screen, [utils/readMail.ts](utils/readMail.ts) reads Gmail every 3 seconds, for a maximum of 60 seconds.
4. The utility accepts only an OTP email with a different ID, which means a new email. An old OTP is never used, and the check does not depend on the computer clock.
5. The test enters the first 4-digit number of the email and makes sure that the portal shows `/profile`.

The admin and System accounts have no OTP, so the tests do not use Gmail for them.

## Project structure

```
.
├── pages/                      Page objects: locators and actions, no assertions
│   ├── signup.pom.ts
│   ├── login.pom.ts
│   ├── adminuser.pom.ts
│   ├── adminuserdetail.pom.ts
│   ├── admintransactions.pom.ts
│   ├── agentcashin.pom.ts
│   ├── profile.pom.ts
│   ├── changepassword.pom.ts
│   └── selfstatement.pom.ts
├── tests/                      Test cases and assertions, one spec per stage
│   ├── signup.spec.ts
│   ├── agentActivation.spec.ts
│   ├── systemDeposit.spec.ts
│   ├── agentTransaction.spec.ts
│   ├── passwordReset.spec.ts
│   └── selfStatement.spec.ts
├── utils/
│   ├── auth.ts                 Login, OTP and saving the session
│   ├── readMail.ts             Reads the OTP from Gmail
│   ├── testData.ts             The new Agent, the customer number, shared data
│   └── csv.ts                  Writes the Self Statement CSV
├── docs/
│   ├── test-cases.csv          Test cases for the Google Sheet
│   └── images/                 Result screenshots
├── playwright.config.ts        Base URL, run order, smoke filter, slow pace
├── .env.example                Template for .env
├── .gitignore                  Files that Git ignores
└── package.json                npm scripts
```

These folders are created by the tests and are ignored by Git: `session/`, `data/`, `output/`, `test-results/` and `playwright-report/`.

The project uses the Page Object Model. Put locators and actions in `pages/`. Put test data and assertions in `tests/`.

### Add a test

1. Add the locators and actions to a page object in `pages/`.
2. Add the test to a spec file in `tests/`. For a positive test that belongs in the smoke suite, add the tag:

   ```ts
   test('my new test', { tag: '@smoke' }, async ({ page }) => {
       // ...
   });
   ```

3. For a new spec file, add the file name (without `.spec.ts`) to the `order` list in `playwright.config.ts`. A file that is not in the list does not run.

**NOTE:** Keep the `grep` line in `playwright.config.ts`. The `--grep` option does not filter the files that other files depend on. The `grep` line applies the smoke filter to them.

## Observations on the portal

These are behaviors that the tests had to work around. They are not failures of the tests.

- **The Self Statement date filter starts one day late at some hours.** The page shows only the transactions of "today" by default, and it takes the date from the server. Between 00:00 and about 06:00 in Bangladesh, new transactions are on the next date and the table says "No transactions found". The tests set the range from yesterday to tomorrow.
- **A wallet has a balance limit.** An account whose balance is high refuses new deposits with the status 208 and the message "Limit exceeded. You cannot deposit any more to this account."
- **Change Password does not ask for the old password.** Anyone with a session can change the password.
- **A pending Agent can ask for an OTP.** The login of an inactive account sends an OTP and does not say that the account is inactive. The tests check the status in the admin user list.
- **The System statement is not a good place to look for a new deposit.** It has 20 rows on a page, oldest first, and grows with every run. The tests look in the statement of the new Agent.
- **A Cash In earns the Agent a commission.** The cash in of 500 Tk gave a commission of 12.50, so the balance after it is 2000 - 500 + commission (1512.50), not 1500.

## Troubleshooting

| Problem | Cause | Solution |
|---|---|---|
| `The Gmail token is expired or wrong (401)` | The access token expired (it lasts about 1 hour), or it is not valid. | Get a new token and update `.env`. |
| `GMAIL_API_TOKEN is not set in .env` | The `.env` file or the value is missing. | Do the [setup](#setup) steps. |
| `No new OTP mail arrived within 60 seconds` | The token belongs to another mailbox, or the email is late. | Check that the token is for the mailbox that receives the OTP emails. Then run again. |
| `Limit exceeded. You cannot deposit any more to this account.` (status 208) | The customer wallet is full. | Set `CUSTOMER_PHONE` in `utils/testData.ts` to another active customer with a low balance. |
| Later tests are skipped (shown as "did not run") | An earlier test failed. | Correct the first failure and run again. |
| `data/agent.json not found` | A spec ran before `signup.spec.ts`. | Run without `--no-deps`. |
| A session file is not found, or a test shows the login page | The session does not exist or it expired (1 hour). | Run the chain again from the start, without `--no-deps`. |
| `listen EADDRINUSE ... 9323` when you open the report | An old report server still runs on this port. | Run `npx playwright show-report --port 9324`, or stop the old server with Ctrl+C in its terminal. |
| The table shows "No transactions found" | The date filter of the portal starts at the server date (see the observations). | The tests handle this. For a manual check, change the From Date. |
| `browserType.launch: Executable doesn't exist` | The browser is not installed. | Run `npx playwright install chromium`. |
| A registration test fails with an existing email, phone or NID | The test data was used before. | The tests create new data from the clock. Run again. |
| A test fails after a change of the portal | A locator or a message changed. | Update the page object in `pages/` or the expected text in `tests/`. |
