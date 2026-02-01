import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Njector } from '../src/index.js';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';

describe('Njector', () => {
    const njector = new Njector();

    it('should inject content into selectors', () => {
        const html = '<div><h1 id="title">Old Title</h1><div class="content">Old Content</div></div>';
        const injections = [
            { selector: { selector: '#title' }, content: 'New Title' },
            { selector: { selector: '.content' }, content: '<p>New Content with HTML</p>' }
        ];

        const result = njector.inject(html, injections);
        expect(result).toContain('<h1 id="title">New Title</h1>');
        expect(result).toContain('<p>New Content with HTML</p>');
        expect(result).not.toContain('Old Content');
    });

    it('should handle missing selectors gracefully', () => {
        const html = '<div></div>';
        const injections = [{ selector: { selector: '#missing' }, content: 'content' }];
        const result = njector.inject(html, injections);
        expect(result).toBe('<div></div>');
    });

    it('should inject with mapping', () => {
        const html = '<div><h1 id="title"></h1><div class="body"></div></div>';
        const data = {
            title: 'Hello World',
            nested: {
                text: 'Some body text'
            }
        };
        const mapping = {
            '#title': 'title',
            '.body': 'nested.text'
        };

        const result = njector.injectWithMapping(html, data, mapping);
        expect(result).toContain('Hello World');
        expect(result).toContain('Some body text');
    });

    it('should support a mapping function', () => {
        const html = '<div><h1 id="title"></h1><div class="summary"></div></div>';
        const data = {
            firstName: 'John',
            lastName: 'Doe',
            bio: 'Software Engineer'
        };

        const mapping = (d: any) => ([
            { selector: { selector: '#title', key: 'firstName' }, content: `${d.firstName} ${d.lastName}` },
            { selector: { selector: '.summary', key: 'bio' }, content: d.bio }
        ]);

        const result = njector.injectWithMapping(html, data, mapping);
        expect(result).toContain('John Doe');
        expect(result).toContain('Software Engineer');
    });

    it('should support functions as data values', () => {
        const html = '<div><div class="item">Old 1</div><div class="item">Old 2</div></div>';
        const injections = [{
            selector: { selector: '.item' },
            content: (html: string) => `New (${html})`
        }];

        const result = njector.inject(html, injections);
        expect(result).toContain('New (Old 1)');
        expect(result).toContain('New (Old 2)');
    });

    it('should remove elements if removeEmpty is true', () => {
        const njectorWithClear = new Njector({ removeEmpty: true });
        const html = '<div><div id="keep">Keep</div><div id="remove">Remove</div></div>';
        const injections = [{
            selector: { selector: '#remove' },
            content: null
        }];

        const result = njectorWithClear.inject(html, injections);
        expect(result).toContain('Keep');
        expect(result).not.toContain('id="remove"');
    });

    it('should support returning functions from a mapping function', () => {
        const html = '<div><div class="count">0</div></div>';
        const data = { initial: 10 };
        const mapping = (d: any) => ([{
            selector: { selector: '.count' },
            content: (html: string) => String(d.initial + parseInt(html))
        }]);

        const result = njector.injectWithMapping(html, data, mapping);
        expect(result).toContain('<div class="count">10</div>');
    });



    it('should pass key to content function context', () => {
        const html = '<div><div id="item"></div></div>';
        const injections: any[] = [{
            selector: { selector: '#item', key: 'myKey' },
            content: (html: string, ctx: any) => `Key: ${ctx.key}`
        }];

        const result = njector.inject(html, injections);
        expect(result).toContain('Key: myKey');
    });

    it('should use keys as element IDs if no mapping is provided', () => {
        const html = '<div><div id="title"></div><div id="content"></div></div>';
        const data = {
            title: 'Auto Title',
            content: 'Auto Content'
        };

        const result = njector.injectWithMapping(html, data);
        expect(result).toContain('Auto Title');
        expect(result).toContain('Auto Content');
    });

    it('should augment partial mapping with default keys', () => {
        const html = '<div><div id="custom-title"></div><div id="content"></div><div id="extra"></div></div>';
        const data = {
            title: 'Custom Title',
            content: 'Auto Content',
            extra: 'Extra Content',
            nject: {
                mapping: {
                    '#custom-title': 'title'
                }
            }
        };

        // Should use implicit mapping (via getActiveMapping) because no explicit mapping arg is passed
        const result = njector.injectWithMapping(html, data);

        expect(result).toContain('id="custom-title">Custom Title</div>');
        expect(result).toContain('id="content">Auto Content</div>');
        expect(result).toContain('id="extra">Extra Content</div>');
    });

    it('getActiveMapping should return augmented mapping object', () => {
        const data = {
            title: 'My Title',
            description: 'My Description',
            nject: {
                mapping: {
                    '#custom-title': 'title'
                }
            }
        };

        const mapping = njector.getActiveMapping(data);

        expect(mapping).toEqual({
            '#custom-title': 'title',
            '#title': 'title',
            '#description': 'description'
        });
    });
});


