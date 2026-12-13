import { type Locator, type Page } from '@playwright/test';

// The Transaction Lookup of an admin: the full statement of any account, found by phone number
export class AdminTransactionsPage {
    readonly page: Page;
    readonly url = '/admin/transactions';

    readonly phoneInput: Locator;
    readonly searchButton: Locator;
    readonly tableRows: Locator;

    constructor(page: Page) {
        this.page = page;

        this.phoneInput = page.getByRole('textbox', { name: 'e.g. 01686606901' });
        this.searchButton = page.getByRole('button', { name: 'Search →' });
        this.tableRows = page.locator('tbody tr');
    }

    async goto() {
        await this.page.goto(this.url);
    }

    // Shows the statement of one account, for all dates
    async lookup(phone: string) {
        await this.phoneInput.fill(phone);
        const responsePromise = this.page.waitForResponse(
            response => response.url().includes('/transaction/statement/') && response.request().method() === 'GET'
        );
        await this.searchButton.click();
        await responsePromise;
    }

    // The table row of one transaction. Columns: ID, Sender, Receiver, Type, Debit, Credit, Balance, Date
    rowOf(transactionId: string): Locator {
        return this.tableRows.filter({ hasText: transactionId });
    }

    // One cell of a transaction row, counted from 1: 2 = Sender, 3 = Receiver, 4 = Type, 5 = Debit, 6 = Credit, 7 = Balance
    cellOf(transactionId: string, column: number): Locator {
        return this.rowOf(transactionId).locator(`td:nth-child(${column})`);
    }
}
