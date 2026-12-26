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
    const MENU = {key: 'securityMenu', label: `${NAMESPACE}:menu.security`, position: 60};

    // "entries" holds the keys that the modules give to their administration entries.
    const CATEGORIES = [
        {
            key: 'securityMenuAccess',
            label: `${NAMESPACE}:menu.access`,
            entries: ['bruteForceLoginProtection', 'mfa-extensions-settings', 'jahia-sudo-settings', 'sessionManager']
        },
        {
            key: 'securityMenuAlerts',
            label: `${NAMESPACE}:menu.alerts`,
            entries: ['rootLoginNotification', 'jcrAccountCreationNotification']
        },
        {
            key: 'securityMenuProtection',
            label: `${NAMESPACE}:menu.protection`,
            entries: ['clamavFilter', 'content-integrity', 'securityUpdates']
        }
    ];

    // The modules add their entries at 50, 60 and 99, and the copies need them. The shell sorts these
    // numbers as text, so 100 would run before 99. The value 99.9 comes after 99 in both orders.
    const START = 'jahiaApp-init:99.9';

    const target = (parents, position) => `${[ROOT_TARGET, ...parents].join('-')}:${position}`;

    const addGroup = (registry, {key, label}, targets, options = {}) =>
        registry.add('adminRoute', key, {...options, targets, label, isSelectable: false});

    // A copy has its own key, so it has its own address, and the menu highlights the right entry. The
    // key has no "/": Jahia opens the last visited screen again only for an address in two parts.
    const addCopy = (registry, original, categoryKey, position) => {
        const {type, key, targets, ...definition} = original;
        registry.add(type, `security-${key}`, {...definition, targets: [target([categoryKey], position)]});
    };

    const addMenu = ({uiExtender: {registry}, moonstone}) => {
        const categories = CATEGORIES
            .map(category => ({
                ...category,
                originals: category.entries.map(key => registry.get('adminRoute', key)).filter(Boolean)
            }))
            .filter(({originals}) => originals.length > 0);

        if (categories.length === 0) {
            return;
        }

        addGroup(registry, MENU, [target([], MENU.position)], {icon: moonstone.toIconComponent('Security')});
        categories.forEach((category, index) => {
            addGroup(registry, category, [target([MENU.key], index + 1)]);
            category.originals.forEach((original, position) => addCopy(registry, original, category.key, position + 1));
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
