import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Njector, NjectProcessor } from '../src/index.js';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';

describe('NjectProcessor', () => {
    let tempDir: string;
    const njector = new Njector();
    const processor = new NjectProcessor(njector);

    beforeEach(async () => {
        tempDir = path.join(os.tmpdir(), 'nject-test-' + Math.random().toString(36).slice(2));
        await fs.ensureDir(tempDir);
    });

    afterEach(async () => {
        await fs.remove(tempDir);
    });

    it('should use nject object for template and mapping overrides in processDirectory', async () => {
        const templatesDir = path.join(tempDir, 'templates');
        const dataDir = path.join(tempDir, 'data');
        const outputDir = path.join(tempDir, 'dist');

        await fs.ensureDir(templatesDir);
        await fs.ensureDir(dataDir);

        const defaultTemplatePath = path.join(templatesDir, 'default.html');
        await fs.writeFile(defaultTemplatePath, '<html><body><div class="template-type">Default Template</div><div id="content"></div><div id="extra"></div></body></html>');

        const specialTemplatePath = path.join(templatesDir, 'special.html');
        await fs.writeFile(specialTemplatePath, '<html><body><div class="template-type">Special Template</div><div id="content"></div><div id="extra"></div></body></html>');

        await fs.writeJson(path.join(dataDir, 'regular.json'), {
            nject: {
                mapping: {
                    '#content': 'content'
                }
            },
            content: 'Regular Content'
        });

        await fs.writeJson(path.join(dataDir, 'override.json'), {
            nject: {
                template: 'special.html',
                mapping: {
                    '#content': 'content',
                    '#extra': 'extra_field'
                }
            },
            content: 'Override Content',
            extra_field: 'Extra Content'
        });

        await processor.processDirectory(
            defaultTemplatePath,
            dataDir,
            outputDir
        );

        const regularHtml = await fs.readFile(path.join(outputDir, 'regular.html'), 'utf-8');
        const overrideHtml = await fs.readFile(path.join(outputDir, 'override.html'), 'utf-8');

        expect(regularHtml).toContain('Default Template');
        expect(regularHtml).toContain('Regular Content');

        expect(overrideHtml).toContain('Special Template');
        expect(overrideHtml).toContain('Override Content');
        expect(overrideHtml).toContain('Extra Content');
        expect(overrideHtml).not.toContain('Default Template');
    });

    it('should use keys as element IDs if no mapping is provided', async () => {
        const templatesDir = path.join(tempDir, 'templates');
        const dataDir = path.join(tempDir, 'data');
        const outputDir = path.join(tempDir, 'dist');

        await fs.ensureDir(templatesDir);
        await fs.ensureDir(dataDir);

        const templatePath = path.join(templatesDir, 'ids.html');
        await fs.writeFile(templatePath, '<html><body><div id="title"></div><div id="content"></div></body></html>');

        await fs.writeJson(path.join(dataDir, 'automatic.json'), {
            title: 'Auto Title',
            content: 'Auto Content'
        });

        await processor.processDirectory(
            templatePath,
            dataDir,
            outputDir
        );

        const resultHtml = await fs.readFile(path.join(outputDir, 'automatic.html'), 'utf-8');
        expect(resultHtml).toContain('id="title">Auto Title</div>');
        expect(resultHtml).toContain('id="content">Auto Content</div>');
    });

    it('should support a mapping function in bulkProcessWithMapping', async () => {
        const templatesDir = path.join(tempDir, 'templates');
        const outputDir = path.join(tempDir, 'dist');
        await fs.ensureDir(templatesDir);

        const templatePath = path.join(templatesDir, 'bulk.html');
        await fs.writeFile(templatePath, '<html><body><div id="target"></div></body></html>');

        const items = [
            {
                fileName: 'one.html',
                data: { name: 'Alice' }
            },
            {
                fileName: 'two.html',
                data: { name: 'Bob' }
            }
        ];

        const mapping = (data: any) => ([{
            selector: { selector: '#target' },
            content: `Hello ${data.name}`
        }]);

        await processor.bulkProcessWithMapping(templatePath, outputDir, items, mapping);

        const htmlOne = await fs.readFile(path.join(outputDir, 'one.html'), 'utf-8');
        const htmlTwo = await fs.readFile(path.join(outputDir, 'two.html'), 'utf-8');

        expect(htmlOne).toContain('Hello Alice');
        expect(htmlTwo).toContain('Hello Bob');
    });

    it('should pass context to mapping function in bulkProcessWithMapping', async () => {
        const templatesDir = path.join(tempDir, 'templates');
        const outputDir = path.join(tempDir, 'dist');

        await fs.ensureDir(templatesDir);

        const templatePath = path.join(templatesDir, 'context-test.html');
        await fs.writeFile(templatePath, '<html><body><div id="base"></div><div id="default"></div></body></html>');

        const items = [
            {
                fileName: 'item.html',
                data: { some: 'data' }
            }
        ];

        const mapping = (data: any, context: any) => ([
            { selector: { selector: '#base' }, content: context.basePath },
            { selector: { selector: '#default' }, content: context.defaultTemplate }
        ]);

        await processor.bulkProcessWithMapping(
            templatePath,
            outputDir,
            items,
            mapping
        );

        const resultHtml = await fs.readFile(path.join(outputDir, 'item.html'), 'utf-8');
        expect(resultHtml).toContain(`id="base">${templatesDir}</div>`);
        expect(resultHtml).toContain('id="default">context-test.html</div>');
    });
});
