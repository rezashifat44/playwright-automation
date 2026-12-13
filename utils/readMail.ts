import { request, type APIRequestContext } from '@playwright/test';

const GMAIL_MESSAGES_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages';
const OTP_MAIL_TEXT = 'Your One-Time Password';

const POLL_INTERVAL_MS = 3_000;
const MAIL_TIMEOUT_MS = 60_000;

async function createApi(): Promise<APIRequestContext> {
    const token = process.env.GMAIL_API_TOKEN;
    if (!token) {
        throw new Error('GMAIL_API_TOKEN is not set in .env');
    }
    return request.newContext({
        extraHTTPHeaders: { Authorization: `Bearer ${token}` },
    });
}

// Gmail lists the newest mail first, so the first result is the latest OTP mail
async function findLatestOtpMailId(api: APIRequestContext): Promise<string | undefined> {
    const listResponse = await api.get(GMAIL_MESSAGES_URL, {
        params: { q: `"${OTP_MAIL_TEXT}"`, maxResults: 1 },
    });
    if (listResponse.status() === 401) {
        throw new Error('The Gmail token is expired or wrong (401). Get a new access token and put it in GMAIL_API_TOKEN in .env.');
    }
    if (!listResponse.ok()) {
        throw new Error(`Gmail list request failed: ${listResponse.status()} ${await listResponse.text()}`);
    }
    const { messages } = await listResponse.json();
    return messages?.[0]?.id;
}

// Returns the id of the newest OTP mail that exists right now (undefined if there is none).
// Call it just before the login click, then pass the result to extractOTP.
export async function getLatestOtpMailId(): Promise<string | undefined> {
    const api = await createApi();
    try {
        return await findLatestOtpMailId(api);
    } finally {
        await api.dispose();
    }
}

// Waits for an OTP mail that is not the one with id previousMailId, and returns its snippet.
// No clock is compared, so a time difference between this PC and Gmail cannot hide the new mail.
export async function readMail(previousMailId: string | undefined): Promise<string> {
    const api = await createApi();

    try {
        const deadline = Date.now() + MAIL_TIMEOUT_MS;

        while (Date.now() < deadline) {
            const latestId = await findLatestOtpMailId(api);
            if (latestId && latestId !== previousMailId) {
                const mailResponse = await api.get(`${GMAIL_MESSAGES_URL}/${latestId}`);
                if (!mailResponse.ok()) {
                    throw new Error(`Gmail read request failed: ${mailResponse.status()} ${await mailResponse.text()}`);
                }
                const { snippet } = await mailResponse.json();
                return snippet;
            }

            await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS));
        }

        throw new Error(`No new OTP mail arrived within ${MAIL_TIMEOUT_MS / 1000} seconds of login`);
    } finally {
        await api.dispose();
    }
}

// Returns only the 4-digit OTP from the first OTP mail that arrives after previousMailId
export async function extractOTP(previousMailId: string | undefined): Promise<string> {
    const snippet = await readMail(previousMailId);
    const otp = snippet.match(/\b\d{4}\b/)?.[0];
    if (!otp) {
        throw new Error(`No 4-digit OTP found in the mail snippet: ${snippet}`);
    }
    return otp;
}
