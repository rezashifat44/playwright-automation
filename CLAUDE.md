# CLAUDE.md

Guidance for Claude Code when working in this folder (`dmoney-playwright-automation`). The `CLAUDE.md` one level up (`d:\Work\SDET`) describes a different project (a console blog app) and does not apply here.

## Overview

Playwright + TypeScript UI automation for the dMoney practice portal, `https://dmoneyportal.roadtocareer.net` (live site, shared with others). Page Object Model: locators and actions in `pages/`, test data and assertions in `tests/`. This is also a course assignment; the work is delivered in phases so the user can read and run each one.

## Commands

```powershell
npm install
npx playwright install chromium
npm test                      # all tests (regression)
npm run test:smoke            # only tests tagged @smoke
npx playwright test tests/<file>.spec.ts --no-deps   # one file, needs valid saved sessions
npx playwright show-report
```

- Browser runs headed (`headless: false` in `playwright.config.ts`).
- `.env` (git-ignored) must hold `GMAIL_API_TOKEN`, an OAuth access token with `gmail.readonly`. It expires after about 1 hour (symptom: `401 Invalid Credentials`). Ask the user for a fresh one; never print it or commit it.
- No Python on this machine. Edit files with the editor tools.

## The assignment (current work)

Automate one end-to-end journey:
1. Open the portal, go to Sign Up, register a new **Agent**.
2. Log in as Admin (`admin@dmoney.com` / `1234`), find the new Agent, activate it.
3. Log in as System (`system@dmoney.com` / `1234`), deposit **2000 Tk** to the Agent.
4. Log in as the new Agent, verify balance is exactly 2000, deposit **500 Tk** to an existing Customer (`01710264133`), verify success and the new balance, log out.
5. Reset the Agent password; verify the old password fails and the new one works.
6. Open **Self Statement**, extract the whole table, save it to `self_statement_<YYYY-MM-DD>.csv`.

Required coverage: Agent registration succeeds and the Agent is initially inactive; Admin login; Agent in Admin user list; activation, and still active after reload; System login; 2000 deposit and its transaction record; Agent login after activation; balance exactly 2000; 500 cash-in and balance update; cash-in visible in Self Statement; logout; password reset; old password fails; new password works; Self Statement has the expected data; CSV saved.

Submission items: at least 1 negative test; test cases in a Google Sheet (link in README); headed-run video in README; Regression Test Result screenshot; a smoke suite of positive tests only plus its screenshot; `.gitignore` and a well-organised README; repo URL. The user does the Google Sheet, video upload, screenshots and repo push; Claude prepares the content and config.

## Decisions made with the user

- The original tests (customer login, send money, admin role search, old agent cash in) were removed. They were not in the task, and the old Agent has no money, so they failed. `npm test` runs only the assignment tests (26 tests).
- New Agent email is `r02.shifat+<timestamp>@gmail.com` so its OTP mail lands in the mailbox read through the Gmail API.
- The 500 Tk goes to customer `01870167115` (`CUSTOMER_PHONE` in `utils/testData.ts`). The first customer, `01710264133`, was filled by repeated runs: the portal answered 208 "Limit exceeded. You cannot deposit any more to this account." at 10,000 Tk in total. Each full run adds 500 Tk, so change the number when that happens again.
- The journey is split into chained spec files, one per stage, in the `order` list in `playwright.config.ts`: signup, agentActivation, systemDeposit, agentTransaction, passwordReset, selfStatement. Each project depends on the one before it. The new Agent's details are written to `data/agent.json` (git-ignored) and read by later specs, like the `session/*.json` files. A new spec file must be added to `order` or it will not run.

## Phases

0. Housekeeping: this file, `.gitignore`, `utils/testData.ts`. **Done.**
1. Sign up Agent, verify inactive (+ negative sign-up tests). **Done.**
2. Admin finds and activates the Agent, still active after reload. **Done.**
3. System login, deposit 2000, verify the record (admin Transaction Lookup, not the shared System statement). **Done.**
4. Agent login with OTP, balance 2000, cash in 500, balance, statement row. **Done.**
5. Password change (the "reset"), logout, old password fails, new works. **Done.** Logout is tested here, not in phase 4.
6. Self Statement extraction and CSV (`output/self_statement_<date>.csv`). **Done.**
7. Smoke check (19 pass), README, `.env.example`, `docs/test-cases.csv`. **Done** except what only the user can do: Google Sheet link, video (the user records it; for a slow pace uncomment `launchOptions: { slowMo: 700 }` in `playwright.config.ts`), the two screenshots in `docs/images/`, GitHub repo.

The old README and `.env.example` were deleted on purpose; write new ones in phase 7.

## Test names

20 tests are named exactly like the 20 coverage items of the assignment ("Verify Agent registration is successful." and so on). Keep these names. The 6 extra negative tests start with "Negative:". Positive tests carry `@smoke`.

Specs whose tests depend on each other use `test.describe.configure({ mode: 'serial' })`, and `loginAndSaveSession` deletes the old session file first. So a failed login skips the rest of the file and never runs it with a session from an earlier run.

## Known portal behaviour (found while testing)

- Registration returns status `pending`; a pending Agent can still receive an OTP at login.
- The System account (`system@dmoney.com`) is an Agent-role account with no OTP; it deposits through the Agent Cash In page.
- Admin and System logins have no OTP: `loginAndSaveSession(..., false)` skips Gmail for them.
- Cash in earns the Agent a commission (500 Tk gave 12.50), so the balance after is 2000 - 500 + commission.
- Change Password asks only for a new password and a confirmation (no old password).
- Self Statement lists oldest first, 20 per page, and defaults its date filter to the server's (UTC) date, so transactions made 00:00-06:00 in Bangladesh are hidden by default. `SelfStatementPage.goto()` sets yesterday-tomorrow.
- The System statement grows by one row per run, so never look for a new deposit there.

## Architecture

- `pages/`: one page object per screen (`login`, `adminuser`, `agentcashin`, `sendmoney`, and new ones per phase). Locators in the constructor, actions as methods, no assertions.
- `tests/`: one spec per stage, assertions here. Select the saved login with `test.use({ storageState: 'session/<role>.json' })`.
- `utils/readMail.ts`: OTP from Gmail. `getLatestOtpMailId()` is called before the login click; `extractOTP(previousMailId)` then waits for a different, newer OTP mail (no clock comparison, that caused a race earlier).
- `utils/testData.ts`: reads and writes `data/agent.json` and builds unique Agent data.
- `session/` (saved logins), `data/` (shared test data), `output/` (CSV) and `test-results/` are git-ignored.
- Tests run one at a time (`workers: 1`) because accounts and the OTP mailbox are shared.

## Conventions

- Follow the existing style: short comments that explain why, locators by role or label, tests tagged `{ tag: '@smoke' }` only if positive.
- Tests change real data on the live portal; use test accounts only.
- Keep the `grep` line in `playwright.config.ts`; it makes `--grep @smoke` also filter dependency projects.
