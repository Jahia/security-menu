import {deleteUser} from '@jahia/cypress';
import {hasOldShell, line, MENU_KEY, newPassword, openAdministration, openLine, recreateUser, titlesUnder} from '../support/menu';

/** What the menu shows to users with fewer permissions than `root`, and in another language. */
describe('Security menu: users', () => {
    const CLAMAV_ADMIN = 'menuClamavAdmin';
    const FRENCH_ADMIN = 'menuFrenchAdmin';
    const PASSWORD = newPassword();

    before(() => {
        recreateUser(CLAMAV_ADMIN, PASSWORD, 'en', 'clamav-filter-administrator');
        recreateUser(FRENCH_ADMIN, PASSWORD, 'fr', 'server-administrator');
    });

    after(() => {
        cy.apolloClient();
        [CLAMAV_ADMIN, FRENCH_ADMIN].forEach(name => deleteUser(name));
    });

    it('shows only the ClamAV screen to a user who has only the ClamAV permission', () => {
        cy.login(CLAMAV_ADMIN, PASSWORD);
        openAdministration();
        openLine(MENU_KEY);
        openLine('securityMenuProtection');

        titlesUnder('securityMenuProtection').should('deep.equal', ['ClamAV Filter']);
        // A category is visible without its entries, but it is not possible to open it.
        ['securityMenuAccess', 'securityMenuAlerts'].forEach(key => {
            line(key).should('be.visible').and('not.have.attr', 'aria-expanded');
        });
        // The original is under System, which this user cannot see.
        line('systemHealth').should('not.exist');
        line('security-clamavFilter').click();
        cy.contains('h1, h2', 'ClamAV Antivirus Settings').should('be.visible');
    });

    it('hides an entry from a server administrator who does not have its permission', () => {
        cy.login(FRENCH_ADMIN, PASSWORD);
        openAdministration();
        ['usersAndRoles', MENU_KEY, 'securityMenuAccess'].forEach(openLine);

        titlesUnder('securityMenuAccess').should('deep.equal', ['MFA Community']);
        ['jahia-sudo-settings', 'security-jahia-sudo-settings'].forEach(key => line(key).should('not.exist'));
    });

    it('is in French for a user who works in French', () => {
        cy.login(FRENCH_ADMIN, PASSWORD);
        openAdministration();
        openLine(MENU_KEY);

        line(MENU_KEY).should('contain.text', 'Sécurité');
        titlesUnder(MENU_KEY).should('deep.equal', ['Accès', 'Alertes et journaux', 'Protection et mises à jour']);

        // ClamAV Filter has no French title.
        openLine('securityMenuProtection');
        const newShellTitles = hasOldShell() ? [] : ['Mises à jour de sécurité', 'Rapport de durcissement'];
        titlesUnder('securityMenuProtection')
            .should('deep.equal', ['ClamAV Filter', 'Intégrité du contenu', ...newShellTitles]);
    });
});
