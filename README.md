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
| Alerts and logs | `security-event-log`, from its first version with a screen | Configuration |
| Protection and updates | `clamav-filter` | System Health |
| Protection and updates | `content-integrity` | System Health |
| Protection and updates | `security-updates` | System Components |
| Protection and updates | `hardening-report`, from its first version with a screen | Configuration |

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
2. Add the key to the unit tests.
3. Add a row to the table of this document.

## License

MIT. See [LICENSE.txt](LICENSE.txt).
