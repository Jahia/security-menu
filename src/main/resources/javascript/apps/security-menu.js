/*
 * Adds the entry "Security" to the server administration. It holds copies of the entries that the
 * security modules add to the other menus. The original entries stay where they are.
 *
 * The Jahia shell loads this file as it is: there is no front-end build.
 */
(() => {
    'use strict';

    const NAMESPACE = 'security-menu';
    const REMOTE = '@jahia/security-menu';
    const ROOT_TARGET = 'administration-server';

    // Jahia puts System at 50 and About Jahia at 100.
    const MENU = {key: 'securityMenu', label: `${NAMESPACE}:menu.security`, icon: 'Security', position: 60};

    // "entries" holds the keys that the modules give to their administration entries. An icon is the
    // name of a Moonstone icon. The copy uses it only when the original entry has no icon.
    const CATEGORIES = [
        {
            key: 'securityMenuAccess',
            label: `${NAMESPACE}:menu.access`,
            icon: 'Key',
            entries: [
                {key: 'bruteForceLoginProtection', icon: 'Password'},
                {key: 'mfa-extensions-settings', icon: 'Setting'},
                {key: 'jahia-sudo-settings', icon: 'Lock'},
                {key: 'sessionManager', icon: 'Group'}
            ]
        },
        {
            key: 'securityMenuAlerts',
            label: `${NAMESPACE}:menu.alerts`,
            icon: 'Notifications',
            entries: [
                {key: 'rootLoginNotification', icon: 'Crown'},
                {key: 'jcrAccountCreationNotification', icon: 'AddPerson'},
                {key: 'securityEventLog', icon: 'FileText'}
            ]
        },
        {
            key: 'securityMenuProtection',
            label: `${NAMESPACE}:menu.protection`,
            icon: 'Check',
            entries: [
                {key: 'clamavFilter', icon: 'Bug'},
                {key: 'content-integrity', icon: 'Task'},
                {key: 'securityUpdates', icon: 'Reload'},
                {key: 'hardeningReport', icon: 'Report'}
            ]
        }
    ];

    // The modules add their entries at 50, 60 and 99, and the copies need them. The shell sorts these
    // numbers as text, so 100 would run before 99. The value 99.9 comes after 99 in both orders.
    const START = 'jahiaApp-init:99.9';

    const target = (parents, position) => `${[ROOT_TARGET, ...parents].join('-')}:${position}`;

    const addGroup = ({registry, toIcon}, {key, label, icon}, targets) =>
        registry.add('adminRoute', key, {targets, label, icon: toIcon(icon), isSelectable: false});

    // A copy has its own key, so it has its own address, and the menu highlights the right entry. The
    // key has no "/": Jahia opens the last visited screen again only for an address in two parts.
    const addCopy = ({registry, toIcon}, {original, icon}, targets) => {
        const {type, key, ...definition} = original;
        registry.add(type, `security-${key}`, {...definition, icon: definition.icon || toIcon(icon), targets});
    };

    // Sorts by the title that the user sees, so the order follows the language of the user.
    const byTitle = i18n => (a, b) => i18n.t(a.original.label).localeCompare(i18n.t(b.original.label), i18n.language);

    const addMenu = ({uiExtender: {registry}, moonstone, i18n}) => {
        const shell = {registry, toIcon: name => moonstone.toIconComponent(name)};
        const categories = CATEGORIES
            .map(category => ({
                ...category,
                sources: category.entries
                    .map(({key, icon}) => ({original: registry.get('adminRoute', key), icon}))
                    .filter(({original}) => original)
                    .sort(byTitle(i18n))
            }))
            .filter(({sources}) => sources.length > 0);

        if (categories.length === 0) {
            return;
        }

        addGroup(shell, MENU, [target([], MENU.position)]);
        categories.forEach((category, index) => {
            addGroup(shell, category, [target([MENU.key], index + 1)]);
            category.sources.forEach((source, position) => addCopy(shell, source, [target([category.key], position + 1)]));
        });
    };

    const register = () => {
        const {jahia} = window;
        jahia.uiExtender.registry.add('callback', NAMESPACE, {
            targets: [START],
            callback: async () => {
                await jahia.i18n.loadNamespaces(NAMESPACE);
                addMenu(jahia);
            }
        });
    };

    // The two functions that the shell calls on each module. The shell adds a property to this object.
    window.appShell.remotes[REMOTE] = {
        init: async () => {},
        get: async part => {
            if (part !== './init') {
                throw new Error(`${REMOTE} has no part ${part}`);
            }

            return () => ({default: register});
        }
    };
})();
