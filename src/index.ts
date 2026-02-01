import * as cheerio from 'cheerio';
import { NjectProcessor } from './processor.js';

export { NjectProcessor };

export interface NjectOptions {
    /**
     * If true, removes the selector elements if the content is null or undefined.
     * Default: false
     */
    removeEmpty?: boolean;
}

export interface NjectContext {
    /**
     * The directory where templates are stored.
     */
    basePath: string;
    /**
     * The name/path of the default template being used.
     */
    defaultTemplate: string;
}

export interface NjectSelector {
    selector: string;
    key?: string;
}

/**
 * Content can be a string, null/undefined (for removal/skipping), 
 * or a function that returns the new HTML content based on the old content.
 */
export type NjectContent = string | null | undefined | ((existing_html: string, context: NjectSelector) => string | null | undefined);

export interface NjectInjection {
    selector: NjectSelector;
    content: NjectContent;
}

export type InjectionMap = NjectInjection[];

/**
 * Mapping can be either a record of selectors to data keys (string)
 * or a function that takes the data and returns the final injection values.
 */
export type NjectMapping = Record<string, string> | ((data: any, context: NjectContext) => InjectionMap);

export class Njector {
    private options: NjectOptions;

    constructor(options: NjectOptions = {}) {
        this.options = {
            removeEmpty: false,
            ...options
        };
    }

    /**
     * Injects HTML content into a string of HTML based on selectors.
     * @param html The source HTML template
     * @param injections A mapping of CSS selectors to HTML content strings or functions
     */
    public inject(html: string, injections: InjectionMap): string {
        const isFullDocument = html.toLowerCase().includes('<html');
        const $ = cheerio.load(html, null, isFullDocument);

        for (const { selector, content } of injections) {
            const elements = $(selector.selector);

            if (content === null || content === undefined) {
                if (this.options.removeEmpty) {
                    elements.remove();
                }
                continue;
            }

            if (elements.length > 0) {
                if (typeof content === 'function') {
                    elements.each((i, el) => {
                        const $el = $(el);
                        const context = selector;
                        const result = content($el.html() || '', context);
                        if (result !== null && result !== undefined) {
                            $el.html(result);
                        }
                    });
                } else {
                    elements.html(content as any);
                }
            } else {
                console.warn(`No elements found matching selector: ${selector.selector}`);
            }
        }

        return $.html();
    }

    /**
     * Injects data into a template using a mapping object.
     * @param html The source HTML template
     * @param data The raw JSON data
     * @param mapping A mapping of CSS selectors to keys in the data object
     */
    public injectWithMapping(
        html: string,
        data: Record<string, any>,
        mapping?: NjectMapping,
        context?: NjectContext
    ): string {
        let injectionData: InjectionMap;

        if (!mapping) {
            mapping = this.getActiveMapping(data);
        }

        if (typeof mapping === 'function') {
            injectionData = mapping(data, context!);
        } else {
            injectionData = [];
            for (const [selector, dataKey] of Object.entries(mapping)) {
                // Basic support for nested keys via dot notation
                const value = dataKey.split('.').reduce((obj, key) => obj?.[key], data);
                const content = typeof value === 'function' ? (value as any) : (value !== undefined ? String(value) : '');
                injectionData.push({
                    selector: { selector, key: dataKey },
                    content
                });
            }
        }

        return this.inject(html, injectionData);
    }

    /**
     * Helper to get mapping from data or generate a default one based on keys as IDs.
     */
    public getActiveMapping(data: Record<string, any>): Record<string, string> {
        const mapping: Record<string, string> = data.nject?.mapping ? { ...data.nject.mapping } : {};

        // Default: use all keys (except 'nject') as element IDs if not already mapped
        for (const key of Object.keys(data)) {
            if (key === 'nject') continue;
            const selector = `#${key}`;
            if (!mapping[selector]) {
                mapping[selector] = key;
            }
        }
        return mapping;
    }
}
