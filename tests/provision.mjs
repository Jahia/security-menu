// Waits for Jahia, then installs the modules of the manifest and the jars of artifacts/.
import {readdir, readFile} from 'node:fs/promises';
import path from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';

const START_LIMIT_MS = 600_000;
const RETRY_MS = 5_000;
const {JAHIA_URL, MANIFEST, SUPER_USER_PASSWORD} = process.env;

const isUp = async () => {
    try {
        return (await fetch(`${JAHIA_URL}/cms/login`)).status === 200;
    } catch {
        return false;
    }
};

const waitForJahia = async () => {
    const limit = Date.now() + START_LIMIT_MS;
    while (!await isUp()) {
        if (Date.now() > limit) {
            throw new Error(`Jahia did not start at ${JAHIA_URL} in ${START_LIMIT_MS / 1000} seconds`);
        }

        await sleep(RETRY_MS);
    }
};

const filesOf = async folder => (await readdir(folder)).sort().map(name => path.join(folder, name));

/** Sends a provisioning script with its files. Jahia answers 200 also when a module does not start: the specs check that. */
const provision = async (script, type, files) => {
    const form = new FormData();
    form.append('script', new Blob([script], {type}));
    for (const file of files) {
        form.append('file', new Blob([await readFile(file)]), path.basename(file));
    }

    const credentials = Buffer.from(`root:${SUPER_USER_PASSWORD}`).toString('base64');
    const response = await fetch(`${JAHIA_URL}/modules/api/provisioning`, {
        method: 'POST',
        headers: {Authorization: `Basic ${credentials}`},
        body: form
    });
    const answer = await response.text();
    if (!response.ok) {
        throw new Error(`Jahia refused the provisioning call with status ${response.status}: ${answer.slice(0, 500)}`);
    }

    console.log(answer.slice(0, 500));
};

console.log(`Waiting for Jahia at ${JAHIA_URL}`);
await waitForJahia();

console.log(`Installing the modules of ${MANIFEST}`);
await provision(await readFile(MANIFEST), 'text/yaml', await filesOf('assets'));

for (const jar of (await filesOf('artifacts')).filter(file => file.endsWith('-SNAPSHOT.jar'))) {
    const name = path.basename(jar);
    console.log(`Installing ${name}`);
    await provision(JSON.stringify([{installBundle: name, autoStart: true, forceUpdate: true}]), 'application/json', [jar]);
}
