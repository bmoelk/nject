#!/usr/bin/env node
import { Command } from 'commander';
import { NjectProcessor } from './index.js';
import fs from 'fs-extra';
import path from 'path';

const program = new Command();

program
    .name('nject')
    .description('Inject JSON data into HTML templates via CSS selectors')
    .version('1.0.0');

program
    .command('process')
    .description('Process a directory of JSON files against a template')
    .requiredOption('-t, --template <path>', 'Path to HTML template')
    .requiredOption('-d, --data <path>', 'Path to data directory (JSON files)')
    .requiredOption('-o, --output <path>', 'Path to output directory')
    .option('-e, --extension <ext>', 'Output file extension', '.html')
    .action(async (options) => {
        try {
            const processor = new NjectProcessor();
            await processor.processDirectory(
                options.template,
                options.data,
                options.output,
                options.extension
            );

            console.log(`Successfully processed files into ${options.output}`);
        } catch (err) {
            console.error('Error:', err instanceof Error ? err.message : String(err));
            process.exit(1);
        }
    });

program.parse();
