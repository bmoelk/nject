import { Njector } from '../src/index.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function runExample() {
    const njector = new Njector();

    const templatePath = path.join(__dirname, 'templates/page.html');
    const dataDir = path.join(__dirname, 'data');
    const outputDir = path.join(__dirname, 'dist');

    console.log('Generating files...');

    await njector.processDirectory(
        templatePath,
        dataDir,
        outputDir
    );

    console.log('Done! Check the examples/dist directory.');
}

runExample().catch(console.error);
