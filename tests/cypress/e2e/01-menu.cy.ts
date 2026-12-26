import {
    Category,
    CATEGORIES,
    copyOf,
    Entry,
    expectedCategories,
    line,
    MENU_KEY,
    openAdministration,
    openWholeMenu,
    titlesUnder
} from '../support/menu';

/**
 * The whole menu, as `root` sees it: `root` has the permission of each module.
 *
 * The tests share one page, because Jahia loads the interface of every module on each visit.
 */
describe('Security menu: content', {testIsolation: false}, () => {
    let categories: Category[];
    let entries: Entry[];

    before(() => {
        expectedCategories().then(expected => {
            categories = expected;
            entries = expected.flatMap(category => category.entries);
        });
        cy.login();
        openAdministration();
        cy.then(() => openWholeMenu(categories));
    });

    it('is between System and About Jahia', () => {
        titlesUnder().then(titles => {
            const position = titles.indexOf('Security');
            expect(titles.slice(position - 1, position + 2)).to.deep.equal(['System', 'Security', 'About Jahia']);
        });
    });

    it('shows the entries of each category in alphabetical order', () => {
        titlesUnder(MENU_KEY).should('deep.equal', categories.map(({title}) => title));
        categories.forEach(category => {
            titlesUnder(category.key).should('deep.equal', category.entries.map(({title}) => title));
        });
    });

    it('shows an icon on each line', () => {
        [MENU_KEY, ...categories.map(({key}) => key), ...entries.map(copyOf)].forEach(key => {
            line(key).find('svg').not('[data-testid="treeitem-toggle-icon"] svg').should('have.length', 1);
            // Moonstone draws an img, and reports no error, for the name of an icon that it does not have.
            line(key).find('img').should('not.exist');
        });
    });

    it('keeps the original entries in their menus', () => {
        entries.forEach(({key, title, originalTarget}) => {
            line(key).should('contain.text', title)
                .and('have.attr', 'data-registry-target', `administration-server-${originalTarget}`);
        });
    });

    it('opens the same screen from the copy and from the original', () => {
        // Every original, then every copy: the previous screen never has the heading of the next one.
        const originals = entries.map(({key, heading}) => ({key, heading}));
        const copies = entries.map(entry => ({key: copyOf(entry), heading: entry.heading}));
        [...originals, ...copies].forEach(({key, heading}) => {
            line(key).click();
            cy.location('pathname').should('eq', `/jahia/administration/${key}`);
            line(key).should('have.attr', 'aria-selected', 'true');
            cy.contains('h1, h2', heading).should('be.visible');
        });
    });

    it('opens the menu on the right entry when the address of a copy is loaded', () => {
        const [, , protection] = CATEGORIES;
        const [clamav] = protection.entries;
        openAdministration(copyOf(clamav));

        [MENU_KEY, protection.key].forEach(key => line(key).should('have.attr', 'aria-expanded', 'true'));
        line(copyOf(clamav)).should('have.attr', 'aria-selected', 'true');
        cy.contains('h1, h2', clamav.heading).should('be.visible');
    });
});
