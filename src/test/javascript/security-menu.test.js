'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {beforeEach, test} = require('node:test');

const RESOURCES = path.join(__dirname, '../../main/resources/javascript');
const SCRIPT = path.join(RESOURCES, 'apps/security-menu.js');
const REMOTE = '@jahia/security-menu';

// The part of the registry of @jahia/ui-extender that the module uses.
class FakeRegistry {
    constructor() {
        this.entries = new Map();
    }

    add(type, key, service) {
        const id = `${type}-${key}`;
        if (this.entries.has(id)) {
            throw new Error(`Entry already exist for key ${key}`);
        }

        const targets = (service.targets || []).map(target => {
            const [targetId, priority = '0'] = target.split(':');
            return {id: targetId, priority: Number(priority)};
        });
        this.entries.set(id, {...service, targets, type, key});
    }

    get(type, key) {
        return this.entries.get(`${type}-${key}`);
    }

    keysUnder(target) {
        return [...this.entries.values()]
            .filter(entry => entry.type === 'adminRoute')
            .filter(entry => entry.targets.some(t => t.id === target))
            .sort((a, b) => a.targets[0].priority - b.targets[0].priority)
            .map(entry => entry.key);
    }
}

const SOURCES = {
    bruteForceLoginProtection: 'administration-server-configuration:10',
    'mfa-extensions-settings': 'administration-server-configuration:30',
    'jahia-sudo-settings': 'administration-server-usersAndRoles:80',
    sessionManager: 'administration-server-usersAndRoles:99',
    rootLoginNotification: 'administration-server-configuration:20',
    jcrAccountCreationNotification: 'administration-server-configuration:21',
    clamavFilter: 'administration-server-systemHealth:10',
    'content-integrity': 'administration-server-systemHealth:999',
    securityUpdates: 'administration-server-systemComponents:20',
    hardeningReport: 'administration-server-configuration:30',
    securityEventLog: 'administration-server-configuration:10'
};

// The titles that the modules show in English.
const TITLES = {
    bruteForceLoginProtection: 'Brute force login protection',
    'mfa-extensions-settings': 'MFA Community',
    'jahia-sudo-settings': 'Sudo',
    sessionManager: 'Sessions',
    rootLoginNotification: 'Root Login Notification',
    jcrAccountCreationNotification: 'JCR Account Creation Notification',
    securityEventLog: 'security event log',
    clamavFilter: 'ClamAV Filter',
    'content-integrity': 'Content Integrity',
    securityUpdates: 'Security updates',
    hardeningReport: 'Hardening report'
};

let registry;
let namespaces;
let titles;

const addSource = key => registry.add('adminRoute', key, {
    targets: [SOURCES[key]],
    label: `${key}:label`,
    requiredPermission: `${key}Admin`,
    isSelectable: true,
    render: () => key
});

const loadModule = async () => {
    // The browser runs the script again on each page load.
    delete require.cache[SCRIPT];
    require(SCRIPT);
    const remote = global.window.appShell.remotes[REMOTE];
    await remote.init({});
    const factory = await remote.get('./init');
    factory().default();
    return registry.get('callback', 'security-menu');
};

const startWith = async keys => {
    keys.forEach(addSource);
    const callback = await loadModule();
    await callback.callback();
};

beforeEach(() => {
    registry = new FakeRegistry();
    namespaces = [];
    titles = TITLES;
    global.window = {
        appShell: {remotes: {}},
        jahia: {
            uiExtender: {registry},
            i18n: {
                language: 'en',
                loadNamespaces: async name => namespaces.push(name),
                t: label => titles[label.split(':')[0]]
            },
            moonstone: {toIconComponent: name => `icon:${name}`}
        }
    };
});

test('starts after the modules that register their entries at 50, 80 and 99', async () => {
    const {targets} = await loadModule();
    const own = targets.find(target => target.id === 'jahiaApp-init').priority;

    // The shell sorts the priorities as text.
    assert.deepEqual([own, 99, 50, 80].sort(), [50, 80, 99, own]);
    assert.ok(own > 99);
});

test('waits for its labels before it adds the menu', async () => {
    addSource('sessionManager');
    const callback = await loadModule();
    let finishLoading;
    global.window.jahia.i18n.loadNamespaces = name => {
        namespaces.push(name);
        return new Promise(resolve => {
            finishLoading = resolve;
        });
    };

    const started = callback.callback();
    await new Promise(setImmediate);
    assert.deepEqual(namespaces, ['security-menu']);
    assert.equal(registry.get('adminRoute', 'securityMenu'), undefined);

    finishLoading();
    await started;
    assert.ok(registry.get('adminRoute', 'securityMenu'));
});

test('adds the Security entry between System and About Jahia', async () => {
    await startWith(['sessionManager']);

    const menu = registry.get('adminRoute', 'securityMenu');
    assert.deepEqual(menu.targets, [{id: 'administration-server', priority: 60}]);
    assert.equal(menu.isSelectable, false);
    assert.equal(menu.icon, 'icon:Security');
});

test('groups the entries in three categories, in the alphabetical order of their titles', async () => {
    await startWith(Object.keys(SOURCES));

    assert.deepEqual(registry.keysUnder('administration-server-securityMenu'),
        ['securityMenuAccess', 'securityMenuAlerts', 'securityMenuProtection']);
    assert.deepEqual(registry.keysUnder('administration-server-securityMenuAccess'),
        ['security-bruteForceLoginProtection', 'security-mfa-extensions-settings', 'security-sessionManager', 'security-jahia-sudo-settings']);
    assert.deepEqual(registry.keysUnder('administration-server-securityMenuAlerts'),
        ['security-jcrAccountCreationNotification', 'security-rootLoginNotification', 'security-securityEventLog']);
    assert.deepEqual(registry.keysUnder('administration-server-securityMenuProtection'),
        ['security-clamavFilter', 'security-content-integrity', 'security-hardeningReport', 'security-securityUpdates']);
});

test('sorts by the titles of the language of the user', async () => {
    global.window.jahia.i18n.language = 'fr';
    titles = {clamavFilter: 'Filtre ClamAV', 'content-integrity': 'Écarts du contenu', securityUpdates: 'Mises à jour', hardeningReport: 'Durcissement'};

    await startWith(Object.keys(titles));

    // As plain text, "É" would come after "M".
    assert.deepEqual(registry.keysUnder('administration-server-securityMenuProtection'),
        ['security-hardeningReport', 'security-content-integrity', 'security-clamavFilter', 'security-securityUpdates']);
});

test('keeps the screen, the label and the permission of the original in the copy', async () => {
    await startWith(['clamavFilter']);

    const original = registry.get('adminRoute', 'clamavFilter');
    const copy = registry.get('adminRoute', 'security-clamavFilter');
    assert.equal(copy.render, original.render);
    assert.equal(copy.label, original.label);
    assert.equal(copy.requiredPermission, original.requiredPermission);
    assert.equal(copy.isSelectable, true);
});

test('gives an icon that both versions of the shell have to each line of the menu', async () => {
    // Moonstone shows a broken image, and reports no error, for a name that it does not have.
    const known = ['AddPerson', 'Bug', 'Check', 'Crown', 'FileText', 'Group', 'Key', 'Lock', 'Notifications', 'Password', 'Reload', 'Report', 'Security', 'Setting', 'Task'];
    await startWith(Object.keys(SOURCES));

    const lines = [...registry.entries.values()].filter(entry => /^security(-|Menu)/.test(entry.key) && entry.type === 'adminRoute');
    assert.equal(lines.length, 15);
    lines.forEach(line => assert.ok(known.includes(line.icon?.replace('icon:', '')), `${line.key}: ${line.icon}`));
    assert.equal(new Set(lines.map(line => line.icon)).size, 15);
});

test('keeps the icon of the original when it has one', async () => {
    registry.add('adminRoute', 'clamavFilter', {targets: [SOURCES.clamavFilter], label: 'l', icon: 'own icon', render: () => null});
    await startWith([]);

    assert.equal(registry.get('adminRoute', 'security-clamavFilter').icon, 'own icon');
});

test('does not change the original entry', async () => {
    addSource('clamavFilter');
    const before = structuredClone({...registry.get('adminRoute', 'clamavFilter'), render: null});

    const callback = await loadModule();
    await callback.callback();

    assert.deepEqual({...registry.get('adminRoute', 'clamavFilter'), render: null}, before);
});

test('leaves out a module that is not installed, and a category with no entry', async () => {
    await startWith(['sessionManager']);

    assert.deepEqual(registry.keysUnder('administration-server-securityMenu'), ['securityMenuAccess']);
    assert.deepEqual(registry.keysUnder('administration-server-securityMenuAccess'), ['security-sessionManager']);
});

test('adds nothing when no security module is installed', async () => {
    await startWith([]);

    assert.equal(registry.get('adminRoute', 'securityMenu'), undefined);
});

test('uses an address in two parts, so that Jahia can open the last screen again', async () => {
    await startWith(Object.keys(SOURCES));

    const copies = [...registry.entries.values()].filter(entry => entry.key.startsWith('security-') && entry.type === 'adminRoute');
    assert.equal(copies.length, Object.keys(SOURCES).length);
    copies.forEach(copy => assert.ok(!copy.key.includes('/'), copy.key));
});

test('refuses a part that the module does not have', async () => {
    await loadModule();

    await assert.rejects(global.window.appShell.remotes[REMOTE].get('./other'), /\.\/other/);
});

test('has each label in each language', async () => {
    await startWith(Object.keys(SOURCES));

    const keys = [...registry.entries.values()]
        .filter(entry => entry.label?.startsWith('security-menu:'))
        .map(entry => entry.label.split(':')[1]);
    assert.equal(keys.length, 4);
    for (const language of ['en', 'fr']) {
        const labels = JSON.parse(fs.readFileSync(path.join(RESOURCES, `locales/${language}.json`), 'utf8'));
        keys.forEach(key => assert.ok(key.split('.').reduce((node, part) => node?.[part], labels), `${language}: ${key}`));
    }
});
