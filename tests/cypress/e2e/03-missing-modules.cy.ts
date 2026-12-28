import {hasOldShell, line, MENU_KEY, openAdministration, openLine, titlesUnder} from '../support/menu';

/** The menu when some of the modules do not run. */
describe('Security menu: missing modules', () => {
    const ALERT_MODULES = ['jcr-account-creation-notification/2.0.3', 'root-login-notification/2.0.6'];
    // With the old shell, these modules do not run, so there is nothing to stop.
    const NEW_SHELL_MODULES = hasOldShell() ? [] : ['security-event-log/2.0.1', 'security-updates/1.3.0'];
    const MODULES = [...ALERT_MODULES, ...NEW_SHELL_MODULES];

    const provision = (operation: 'startBundle' | 'stopBundle') => cy.runProvisioningScript({
        script: MODULES.map(module => ({[operation]: `org.jahia.community/${module}`}))
    });

    before(() => {
        provision('stopBundle');
    });

    after(() => {
        provision('startBundle');
    });

    it('leaves out a stopped module, and a category with no module', () => {
        cy.login();
        openAdministration();
        openLine(MENU_KEY);

        titlesUnder(MENU_KEY).should('deep.equal', ['Access', 'Protection and updates']);
        line('securityMenuAlerts').should('not.exist');
        openLine('securityMenuProtection');
        const report = hasOldShell() ? [] : ['Hardening report'];
        titlesUnder('securityMenuProtection').should('deep.equal', ['ClamAV Filter', 'Content Integrity', ...report]);
    });
});
