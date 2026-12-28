# Security menu

Security menu is a Jahia 8.2 module. It adds the entry **Security** to the server administration, and
groups there the screens of the security modules.

The module copies the menu entries of the other modules. The original entries stay in their menus,
and both entries open the same screen.

## The menu

The entry is under **Administration** > **Server** > **Security**, between **System Health** and
**About Jahia**.

| Category | Module | Original menu |
|---|---|---|
| Access | `brute-force-login-protection` | Configuration |
| Access | `mfa-factors-extensions` | Configuration |
| Access | `jahia-sudo` | Users and Roles |
| Access | `jahia-session-manager` | Users and Roles |
| Alerts and logs | `root-login-notification` | Configuration |
| Alerts and logs | `jcr-account-creation-notification` | Configuration |
| Alerts and logs | `security-event-log`, from version 2.0.1 | Configuration |
| Protection and updates | `clamav-filter` | System Health |
| Protection and updates | `content-integrity` | System Health |
| Protection and updates | `security-updates` | System Components |
| Protection and updates | `hardening-report`, from version 0.2.0 | Configuration |

- The menu shows the installed modules only. A category with no installed module does not appear, and
  the entry **Security** does not appear when none of these modules is installed.
- The entries of a category are in the alphabetical order of their titles, in the language of the user.
- A copy keeps the label, the screen and the permission of the original entry, so it gives no new
  access to a screen.
- Each line of the menu has an icon. A copy keeps the icon of the original entry. When the original
  entry has none, the module gives an icon to the copy.
- The original menu **System Health** also needs the permission `adminSystemInfos`. A user who has
  the permission of the ClamAV screen, but not `adminSystemInfos`, sees the copy only. The same is
  true for the content integrity screen.
- The names of the menu and of its categories are in English and in French.

## Install

The module needs Jahia 8.2.3.11 or later. It needs no configuration and no restart of Jahia.

1. Open **Administration** > **Server** > **System Components** > **Modules**.
2. Upload `security-menu-<version>.jar`, and start the module.
3. Load the administration page again in the browser.

To remove the menu, stop the module. The original entries do not change.

## Limits

- A user who can see a category name but none of its screens sees an empty category. This occurs when
  the user has access to the server administration, but not the permission of any screen of the
  category.
- The screens of a site, such as the `security.txt` screen, stay in the menu of each site.
- `security-updates` can show its reminder on its own copied screen, because it recognises only its
  original address.
- The module finds an entry by its key. If a later version of a module changes the key, the copy does
  not appear, and the original entry still works.

## Develop

Build with JDK 17 or later and Maven:

```bash
mvn clean install
```

The interface is one file, `src/main/resources/javascript/apps/security-menu.js`. It has no front-end
build and no npm dependency, and Maven installs Node.js for the unit tests only. To run the tests
without Maven, use `npm test`.

To add a screen to the menu:

1. Add the key of its administration entry, and the name of a Moonstone icon, to `CATEGORIES` in that
   file.
2. Add the key to the unit tests, and the entry to `tests/cypress/support/menu.ts`.
3. Add a row to the table of this document.

## End-to-end tests

The folder `tests/` has a Cypress suite. It starts a new Jahia in Docker, installs the menu and the
modules that it copies, and opens the administration in a browser.

You need Docker, a Jahia license and the jar of the module:

```bash
mvn clean install
cp <your license file> /tmp/license.xml   # or set JAHIA_LICENSE to the license in base64
cd tests
./ci.build.sh       # builds the image that runs the tests
./ci.startup.sh     # starts Jahia, then runs the tests
docker compose down
```

A run takes about 7 minutes. The exit code is the result of the tests, and the report is
`tests/results/reports/report.html`. Run `ci.build.sh` again after a change in `tests/` or in the
module, because the image contains both.

| Spec | What it checks |
|---|---|
| `01-menu` | The place of the menu, the order and the icon of the lines, the original entries, and the screen that each copy opens. |
| `02-users` | What a user with one permission sees, what a server administrator sees, and the French titles. |
| `03-missing-modules` | The menu when some of the modules do not run. |

`set-env.sh` lists the settings with their defaults. To change one, set the variable before the call,
or write it in the file `tests/.env`:

- `MANIFEST=provisioning-manifest-old-shell.yml` keeps `app-shell` 3.4.1, which Jahia 8.2.3.12
  ships. `jahia-session-manager`, `security-event-log`, `hardening-report` and `security-updates` do
  not start with that version, so the suite does not expect their entries.
- `JAHIA_IMAGE` gives another version of Jahia.
- `JAHIA_HOST_PORT` and `JAHIA_DEBUG_HOST_PORT` give other ports.

To write a test, keep Jahia running and use the Cypress window:

```bash
cd tests
yarn install
./ci.startup.sh notests    # starts Jahia only
./env.run.sh notests       # installs the modules
source ./set-env.sh
yarn e2e:debug
```

## License

MIT. See [LICENSE.txt](LICENSE.txt).
