import { type Locator, type Page } from '@playwright/test';

// The Self Statement page of an Agent (the System account is an Agent too)
export class SelfStatementPage {
    readonly page: Page;
    readonly url = '/agent/self-statement';

    readonly tableRows: Locator;
    readonly fromDateInput: Locator;
    readonly toDateInput: Locator;

    constructor(page: Page) {
        this.page = page;

        this.tableRows = page.locator('tbody tr');
        this.fromDateInput = page.getByRole('textbox', { name: 'From Date' });
        this.toDateInput = page.getByRole('textbox', { name: 'To Date' });
    }

    async goto() {
        await this.page.goto(this.url);
        await this.showRecentDays();
    }

    // The page shows only today by default, and its idea of "today" is the server date. Between midnight and
    // 6 am in Bangladesh that is yesterday, so new transactions would be hidden. A range from yesterday to
    // tomorrow shows them at any time of the day.
    async showRecentDays() {
        const day = (offset: number) => {
            const date = new Date();
            date.setDate(date.getDate() + offset);
            return date.toLocaleDateString('en-CA'); // YYYY-MM-DD in the local time zone
        };
        await this.fromDateInput.fill(day(-1));
        await this.toDateInput.fill(day(1));
    }

    // Reads the whole table: the header and the rows of every page
    async readTable(): Promise<{ headers: string[]; rows: string[][] }> {
        const nextPageButton = this.page.getByRole('button', { name: 'Go to next page' });
        const rows: string[][] = [];

        // The first row must be a transaction, not the "No transactions found" message
        await this.tableRows.first().locator('td').nth(1).waitFor();

        const headers = (await this.page.getByRole('columnheader').allInnerTexts()).map(text => text.trim());

        while (true) {
            for (const row of await this.tableRows.all()) {
                rows.push((await row.locator('td').allInnerTexts()).map(text => text.trim()));
            }
            if (await nextPageButton.isDisabled()) {
                break;
            }
            const responsePromise = this.page.waitForResponse(
                response => response.url().includes('/transaction/statement/') && response.request().method() === 'GET'
            );
            await nextPageButton.click();
            await responsePromise;
        }

        return { headers, rows };
    }

    // The table row of one transaction. Columns: ID, Sender, Receiver, Type, Debit, Credit, Balance, Date
    rowOf(transactionId: string): Locator {
        return this.tableRows.filter({ hasText: transactionId });
    }

    // One cell of a transaction row, counted from 1: 2 = Sender, 3 = Receiver, 4 = Type, 5 = Debit, 6 = Credit
    cellOf(transactionId: string, column: number): Locator {
        return this.rowOf(transactionId).locator(`td:nth-child(${column})`);
    }
}
