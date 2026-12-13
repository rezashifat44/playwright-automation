import fs from 'fs';
import path from 'path';

// The new Agent created by the sign-up test. Later specs read it from the file, like the session files.
export type AgentData = {
    name: string;
    email: string;
    phone: string;
    password: string;
    // Transaction ID of the 2000 Tk deposit from the System account
    depositTxnId?: string;
    // Transaction ID and resulting balance of the 500 Tk cash in to the customer
    cashInTxnId?: string;
    balanceAfterCashIn?: number;
    // Set by the password reset test
    newPassword?: string;
};

// The existing Customer who receives the 500 Tk cash in. Each full run adds 500 Tk to this account,
// and the portal refuses a deposit when the account is full ("Limit exceeded"), so change it when that happens.
export const CUSTOMER_PHONE = '01870167115';

const AGENT_FILE = path.resolve(__dirname, '..', 'data', 'agent.json');

// Saves the Agent so that the next spec file can use it
export function saveAgent(agent: AgentData): void {
    fs.mkdirSync(path.dirname(AGENT_FILE), { recursive: true });
    fs.writeFileSync(AGENT_FILE, JSON.stringify(agent, null, 2));
}

export function loadAgent(): AgentData {
    if (!fs.existsSync(AGENT_FILE)) {
        throw new Error('data/agent.json not found. Run the sign-up test first.');
    }
    return JSON.parse(fs.readFileSync(AGENT_FILE, 'utf8'));
}

// Merges new values into the saved Agent, for example the new password
export function updateAgent(changes: Partial<AgentData>): AgentData {
    const agent = { ...loadAgent(), ...changes };
    saveAgent(agent);
    return agent;
}

// The plus alias sends the OTP mail to the same Gmail inbox the tests read
export function uniqueEmail(base = 'r02.shifat'): string {
    return `${base}+${Date.now()}@gmail.com`;
}
