# nject

`nject` is a TypeScript package designed to inject HTML content from JSON documents into static HTML templates using CSS selectors. It's ideal for generating static websites from headless CRMs or document databases.

## Features

- **CSS Selectors**: Target any element in your HTML template using standard CSS selectors.
- **Dynamic Overrides**: Object-level configuration (template/mapping) via the `nject` key.
- **Mapping Support**: Map arbitrary JSON structures to your HTML selectors via objects or functions.
- **Bulk Processing**: Generate multiple pages from a directory of JSON files.
- **CLI Tool**: Process templates without writing any code.
- **Lightweight**: Uses Cheerio for fast and efficient DOM manipulation.

## Installation

```bash
npm install nject
```

## Usage

### As a Library

```typescript
import { Njector } from 'nject';

const njector = new Njector();

const html = '<div id="content"></div>';
const data = { content: '<h1>Hello World</h1>' };
const mapping = { '#content': 'content' };

const result = njector.injectWithMapping(html, data, mapping);
console.log(result); // <div id="content"><h1>Hello World</h1></div>
```

### Static Site Generation Example

```typescript
import { Njector } from 'nject';

const njector = new Njector();

await njector.processDirectory(
  './templates/post.html',
  './data/posts',
  './dist/posts'
);
```

> **Note:** If a JSON file does not contain an `nject.mapping` object, `nject` will automatically attempt to inject data into elements whose IDs match the JSON keys (e.g., a `"title"` key will be injected into `<div id="title">`).

### Dynamic Overrides

If a JSON file contains an `nject` key, it can be used to override the default template or mapping for that specific file.

**data/special-page.json:**
```json
{
  "nject": {
    "template": "special-layout.html",
    "mapping": {
      "#title": "headline",
      ".content": "body"
    }
  },
  "headline": "Special Title",
  "body": "Special content..."
}
```

- `template`: Path is resolved relative to the directory of the default template.
- `mapping`: Replaces the default mapping for this file.

### CLI

```bash
nject process \
  --template ./page.html \
  --data ./json-files \
  --output ./build
```

## Options

`Njector` takes an optional options object:

```typescript
const njector = new Njector({
  removeEmpty: true // If true, elements whose mapped content is null/undefined will be removed from the DOM
});
```

## License

MIT
