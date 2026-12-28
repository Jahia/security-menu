import {createUser, deleteUser, getStartedModulesVersion, grantRoles} from '@jahia/cypress';
import {faker} from '@faker-js/faker';

/** An entry that the menu copies: its key, its title, its original menu and position, and the heading of its screen. */
export interface Entry {
    key: string
    title: string
    originalTarget: string
    heading: string
}

export interface Category {
    key: string
    title: string
    entries: Entry[]
}

export const MENU_KEY = 'securityMenu';
export const SESSION_MANAGER: Entry = {key: 'sessionManager', title: 'Sessions', originalTarget: 'usersAndRoles:99', heading: 'Sessions'};
export const HARDENING_REPORT: Entry = {key: 'hardeningReport', title: 'Hardening report', originalTarget: 'configuration:30', heading: 'Hardening report'};
export const SECURITY_EVENT_LOG: Entry = {key: 'securityEventLog', title: 'Security event log', originalTarget: 'configuration:10', heading: 'Security event log'};
export const SECURITY_UPDATES: Entry = {key: 'securityUpdates', title: 'Security updates', originalTarget: 'systemComponents:20', heading: 'Security updates'};

/** The menu in English, in the order that the page shows. */
export const CATEGORIES: Category[] = [
    {
        key: 'securityMenuAccess',
        title: 'Access',
        entries: [
            {key: 'bruteForceLoginProtection', title: 'Brute force login protection', originalTarget: 'configuration:10', heading: 'Brute Force Login Protection'},
            {key: 'mfa-extensions-settings', title: 'MFA Community', originalTarget: 'configuration:30', heading: 'MFA Community - global configuration'},
            SESSION_MANAGER,
            {key: 'jahia-sudo-settings', title: 'Sudo', originalTarget: 'usersAndRoles:80', heading: 'Sudo settings'}
        ]
    },
    {
        key: 'securityMenuAlerts',
        title: 'Alerts and logs',
        entries: [
            {key: 'jcrAccountCreationNotification', title: 'JCR Account Creation Notification', originalTarget: 'configuration:21', heading: 'JCR Account Creation Notification Settings'},
            {key: 'rootLoginNotification', title: 'Root Login Notification', originalTarget: 'configuration:20', heading: 'Root Login Notification Settings'},
            SECURITY_EVENT_LOG
        ]
    },
    {
        key: 'securityMenuProtection',
        title: 'Protection and updates',
        entries: [
            {key: 'clamavFilter', title: 'ClamAV Filter', originalTarget: 'systemHealth:10', heading: 'ClamAV Antivirus Settings'},
            {key: 'content-integrity', title: 'Content Integrity', originalTarget: 'systemHealth:999', heading: 'Content Integrity'},
            HARDENING_REPORT,
            SECURITY_UPDATES
        ]
    }
];

export const ORIGINAL_MENUS = ['usersAndRoles', 'systemComponents', 'configuration', 'systemHealth'];

export const copyOf = (entry: Entry): string => `security-${entry.key}`;

/** The modules whose entries the menu copies. The provisioning call reports no error when one does not start. */
export const SOURCE_MODULES = [
    'brute-force-login-protection',
    'clamav-filter',
    'content-integrity',
    'hardening-report',
    'jahia-session-manager',
    'jahia-sudo',
    'jcr-account-creation-notification',
    'mfa-factors-extensions',
    'root-login-notification',
    'security-event-log',
    'security-updates'
];

/** These modules need app-shell 4.1: they do not start with an older shell. */
const NEW_SHELL_MODULES = ['hardening-report', 'jahia-session-manager', 'security-event-log', 'security-updates'];
const NEW_SHELL_ENTRIES = [HARDENING_REPORT, SESSION_MANAGER, SECURITY_EVENT_LOG, SECURITY_UPDATES];

export const hasOldShell = (): boolean => Cypress.env('MANIFEST') === 'provisioning-manifest-old-shell.yml';

/** Checks that the modules run, and gives the menu that they must produce. */
export const expectedCategories = (): Cypress.Chainable<Category[]> => getStartedModulesVersion()
    .then((modules: Array<{id: string, version: string}>) => {
        const started = modules.map(({id}) => id);
        const shell = modules.filter(({id}) => id === 'app-shell').map(({version}) => version.split('.')[0]);
        expect(shell, 'major version of app-shell').to.deep.equal([hasOldShell() ? '3' : '4']);
        const expected = SOURCE_MODULES.filter(id => !(hasOldShell() && NEW_SHELL_MODULES.includes(id)));
        expect(started, 'started modules').to.include.members([...expected, 'security-menu']);
        return cy.wrap(CATEGORIES.map(category => ({
            ...category,
            entries: category.entries.filter(entry => !(hasOldShell() && NEW_SHELL_ENTRIES.includes(entry)))
        })), {log: false});
    });

/** A password for a throwaway user of one run. No fixed password is in the repository. */
export const newPassword = (): string => `Cy${faker.string.alphanumeric(24)}9a`;

/** A test as `root` proves nothing about permissions: each test user gets one server role. */
export const recreateUser = (name: string, password: string, language: string, role: string): void => {
    deleteUser(name);
    createUser(name, password, [{name: 'preferredLanguage', value: language}]);
    grantRoles('/', [role], name, 'USER');
};

/** A line of the menu. Jahia writes the key of the entry in the attribute data-sel-role. */
export const line = (key: string): Cypress.Chainable<JQuery<HTMLElement>> => cy.get(`[role="treeitem"][data-sel-role="${key}"]`);

export const openAdministration = (key = ''): void => {
    cy.visit(`/jahia/administration/${key}`);
    // The shell first loads the script of every module.
    cy.get('[role="treeitem"][data-sel-role="usersAndRoles"]', {timeout: 60000}).should('be.visible');
};

export const openWholeMenu = (categories: Category[]): void => {
    [...ORIGINAL_MENUS, MENU_KEY, ...categories.map(({key}) => key)].forEach(openLine);
};

export const openLine = (key: string): void => {
    line(key).then(item => {
        if (item.attr('aria-expanded') === 'false') {
            cy.wrap(item).click();
        }
    });
    line(key).should('have.attr', 'aria-expanded', 'true');
};

/** The titles of the lines directly under an open line, in the order of the page. Without a key, the first level. */
export const titlesUnder = (key?: string): Cypress.Chainable<string[]> => cy.get('[role="treeitem"]').then(items => {
    const all = items.toArray();
    const level = (item: HTMLElement): number => Number(item.getAttribute('aria-level'));
    const parent = all.findIndex(item => item.getAttribute('data-sel-role') === key);
    const parentLevel = key ? level(all[parent]) : 0;
    const after = all.slice(parent + 1);
    const end = after.findIndex(item => level(item) <= parentLevel);
    return after.slice(0, end === -1 ? after.length : end)
        .filter(item => level(item) === parentLevel + 1)
        .map(item => item.innerText.trim());
});
