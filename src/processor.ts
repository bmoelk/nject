import fs from 'fs-extra';
import * as path from 'path';
import { glob } from 'glob';
import { Njector, NjectMapping, InjectionMap, NjectContext } from './index.js';

export class NjectProcessor {
    private njector: Njector;

    constructor(njector?: Njector) {
        this.njector = njector || new Njector();
    }



    /**
     * Processes a single template file and writes the result to an output file.
     */
    public async processFile(
        templatePath: string,
        outputPath: string,
        injections: InjectionMap
    ): Promise<void> {
        const template = await fs.readFile(templatePath, 'utf-8');
        const result = this.njector.inject(template, injections);
        await fs.ensureDir(path.dirname(outputPath));
        await fs.writeFile(outputPath, result, 'utf-8');
    }

    /**
     * Processes a single template file with mapping.
     */
    public async processFileWithMapping(
        templatePath: string,
        outputPath: string,
        data: Record<string, any>
    ): Promise<void> {
        const context: NjectContext = {
            basePath: path.dirname(templatePath),
            defaultTemplate: path.basename(templatePath)
        };

        let actualTemplatePath = templatePath;
        const njectConfig = data.nject;

        if (njectConfig?.template) {
            actualTemplatePath = path.resolve(context.basePath, njectConfig?.template);
        }

        const activeMapping = this.njector.getActiveMapping(data);
        const template = await fs.readFile(actualTemplatePath, 'utf-8');
        const result = this.njector.injectWithMapping(template, data, activeMapping, context);
        await fs.ensureDir(path.dirname(outputPath));
        await fs.writeFile(outputPath, result, 'utf-8');
    }

    /**
     * Processes a directory of JSON files against a template.
     * @param templatePath Path to the HTML template
     * @param dataDir Path to directory containing JSON files
     * @param outputDir Path to output directory
     * @param mapping Mapping of selectors to JSON keys
     * @param extension Extension of the output files (default: .html)
     */
    public async processDirectory(
        templatePath: string,
        dataDir: string,
        outputDir: string,
        extension: string = '.html'
    ): Promise<void> {
        const defaultTemplate = await fs.readFile(templatePath, 'utf-8');
        const context: NjectContext = {
            basePath: path.dirname(templatePath),
            defaultTemplate: path.basename(templatePath)
        };
        const files = await glob('**/*.json', { cwd: dataDir });

        for (const file of files) {
            const dataPath = path.join(dataDir, file);
            const data = await fs.readJson(dataPath);
            const njectConfig = data.nject;

            let template = defaultTemplate;
            if (njectConfig?.template) {
                const specificTemplatePath = path.resolve(context.basePath, njectConfig.template);
                template = await fs.readFile(specificTemplatePath, 'utf-8');
            }

            const activeMapping = this.njector.getActiveMapping(data);
            const result = this.njector.injectWithMapping(template, data, activeMapping, context);

            const fileName = file.replace(/\.json$/, extension);
            const outputPath = path.join(outputDir, fileName);

            await fs.ensureDir(path.dirname(outputPath));
            await fs.writeFile(outputPath, result, 'utf-8');
        }
    }

    /**
     * Processes multiple sets of data against a template using mapping.
     */
    public async bulkProcessWithMapping(
        templatePath: string,
        outputDir: string,
        items: Array<{ fileName: string; data: Record<string, any> }>,
        mapping?: NjectMapping
    ): Promise<void> {
        const defaultTemplate = await fs.readFile(templatePath, 'utf-8');
        const context: NjectContext = {
            basePath: path.dirname(templatePath),
            defaultTemplate: path.basename(templatePath)
        };

        for (const item of items) {
            const njectConfig = item.data.nject;
            let template = defaultTemplate;
            if (njectConfig?.template) {
                const specificTemplatePath = path.resolve(context.basePath, njectConfig.template);
                template = await fs.readFile(specificTemplatePath, 'utf-8');
            }
            const activeMapping = mapping || this.njector.getActiveMapping(item.data);
            const result = this.njector.injectWithMapping(template, item.data, activeMapping, context);
            const outputPath = path.join(outputDir, item.fileName);
            await fs.ensureDir(path.dirname(outputPath));
            await fs.writeFile(outputPath, result, 'utf-8');
        }
    }
}
