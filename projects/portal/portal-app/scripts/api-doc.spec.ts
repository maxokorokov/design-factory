import { describe, expect, it } from 'vitest';
import { parseOutApiDocs } from './api-doc';

// Tests reach into the parsed map with dynamic property access; loosen the
// strongly-typed result so assertions stay terse without per-access guards.
// Member containers stay arrays so `.map`/`.find` callbacks infer their params.
interface LooseEntry {
  inputs: any[];
  outputs: any[];
  models: any[];
  methods: any[];
  properties: any[];
  [key: string]: any;
}
const apiDoc = (files: string[]): Record<string, LooseEntry> =>
  parseOutApiDocs(files) as unknown as Record<string, LooseEntry>;

describe('api doc test suite', () => {
  it('should return [] if there are no docs to extract', () => {
    expect(apiDoc(['./scripts/api-doc-test-cases/no-docs.ts'])).toEqual({});
  });

  it('should extract basic info from directives and components', () => {
    const docs = apiDoc(['scripts/api-doc-test-cases/directives-no-in-out.ts']);

    expect(Object.keys(docs).length).toBe(2);

    expect(docs.Foo.fileName).toBe('scripts/api-doc-test-cases/directives-no-in-out.ts');
    expect(docs.Foo.className).toBe('Foo');
    expect(docs.Foo.selector).toBe('[foo]');
    expect(docs.Foo.description).toBe('<p>Foo doc</p>');
    expect(docs.Foo.exportAs).toBe('foo');

    expect(docs.Bar.fileName).toBe('scripts/api-doc-test-cases/directives-no-in-out.ts');
    expect(docs.Bar.className).toBe('Bar');
    expect(docs.Bar.selector).toBe('bar');
    expect(docs.Bar.exportAs).toBeUndefined();
    expect(docs.Bar.description).toBe('<p>Bar doc</p>');
  });

  it('should extract basic type info from classes', () => {
    const docs = apiDoc(['scripts/api-doc-test-cases/types.ts']);

    expect(Object.keys(docs).length).toBe(5);

    expect(docs.NgbDirective.type).toBe('Directive');
    expect(docs.NgbComponent.type).toBe('Component');
    expect(docs.NgbService.type).toBe('Service');
    expect(docs.NgbClass.type).toBe('Class');
    expect(docs.NgbInterface.type).toBe('Interface');
  });

  it('should extract inputs info', () => {
    const inputDocs = apiDoc(['./scripts/api-doc-test-cases/directives-with-inputs.ts']).Foo.inputs;

    expect(inputDocs.length).toBe(3);

    expect(inputDocs[0].name).toBe('bar');
    expect(inputDocs[0].defaultValue).toBeUndefined();
    expect(inputDocs[0].type).toBe('string');
    expect(inputDocs[0].description).toBe('<p>Bar doc</p>');

    expect(inputDocs[1].name).toBe('baz');
    expect(inputDocs[1].defaultValue).toBeUndefined();
    expect(inputDocs[1].type).toBe('string | boolean');
    expect(inputDocs[1].description).toBe('');

    expect(inputDocs[2].name).toBe('foo');
    expect(inputDocs[2].defaultValue).toBe('5');
    expect(inputDocs[2].type).toBe('number');
    expect(inputDocs[2].description).toBe('<p>Has default value</p>');
  });

  it('should extract input default value', () => {
    const inputDocs = apiDoc(['./scripts/api-doc-test-cases/directives-with-inputs-default-vals.ts']).Foo.inputs;

    expect(inputDocs.length).toBe(3);

    expect(inputDocs[0].defaultValue).toBe('false');
    expect(inputDocs[1].defaultValue).toBe('5');
    // String defaults are reported single-quoted.
    expect(inputDocs[2].defaultValue).toBe("'bar'");
  });

  it('should use jsdoc default value when present', () => {
    const docs = apiDoc(['./scripts/api-doc-test-cases/directives-with-jsdoc-default-vals.ts']).Foo;
    const inputDocs = docs.inputs;

    expect(inputDocs.length).toBe(2);

    expect(inputDocs[0].defaultValue).toBe('true');
    expect(inputDocs[1].defaultValue).toBe("'md'");

    // A model is reported in its own `models` bucket, not as an input/output.
    expect(docs.models.length).toBe(1);
    expect(docs.models[0].name).toBe('modelDefault');
    expect(docs.models[0].defaultValue).toBe('false');
    expect(docs.models[0].type).toBe('boolean');
  });

  it('should only report literal/object initializers as defaults, not expressions', () => {
    const docs = apiDoc(['./scripts/api-doc-test-cases/directives-with-expression-defaults.ts']).Foo;
    const input = (name: string) => docs.inputs.find((i) => i.name === name);
    const prop = (name: string) => docs.properties.find((p) => p.name === name);

    // Object-literal default is meaningful and kept.
    expect(input('options').defaultValue).toBe('{ exact: false }');
    // Function-expression default is not reported.
    expect(input('formatter').defaultValue).toBeUndefined();
    // Computed/signal properties carry no default value.
    expect(prop('derived').defaultValue).toBeUndefined();
    expect(prop('items').defaultValue).toBeUndefined();
  });

  it('should normalize @defaultValue quoting: bare keywords/numbers/expressions, single-quoted strings', () => {
    const inputs = apiDoc(['./scripts/api-doc-test-cases/directives-with-default-value-styles.ts']).Foo.inputs;
    const dv = (name: string) => inputs.find((i) => i.name === name).defaultValue;

    // Keywords render bare regardless of how the author wrapped them.
    expect(dv('quotedKeyword')).toBe('false');
    expect(dv('backtickKeyword')).toBe('true');
    // String values stay single-quoted.
    expect(dv('quotedString')).toBe("'md'");
    expect(dv('backtickQuotedString')).toBe("'end'");
    // Numbers and expressions render bare.
    expect(dv('numberValue')).toBe('2');
    expect(dv('expressionValue')).toBe("() => ''");
    // Dotted member references render bare, not as a quoted string.
    expect(dv('memberRef')).toBe('document.body');
  });

  it('should extract inferred types', () => {
    const inputDocs = apiDoc(['./scripts/api-doc-test-cases/directives-with-inputs-types-to-infer.ts']).Foo.inputs;

    expect(inputDocs.length).toBe(3);

    expect(inputDocs[0].defaultValue).toBe('false');
    expect(inputDocs[0].type).toBe('boolean');
    expect(inputDocs[1].defaultValue).toBe('5');
    expect(inputDocs[1].type).toBe('number');
    expect(inputDocs[2].defaultValue).toBe("'bar'");
    expect(inputDocs[2].type).toBe('string');
  });

  it('should preserve explicit Angular signal API type arguments', () => {
    const docs = apiDoc(['./scripts/api-doc-test-cases/directives-with-wrapped-type-aliases.ts']).Foo;

    // Models are reported in their own bucket, so plain inputs remain here.
    expect(docs.inputs.map(({ name, type }) => [name, type])).toEqual([
      ['inferredBoolean', 'boolean'],
      ['inlineUnion', "'start' | 'end'"],
      ['publicAlias', 'PublicSize'],
      ['requiredAlias', 'PublicSize'],
      ['transitiveAlias', 'TransitiveSize']
    ]);
    expect(docs.models.map(({ name, type }) => [name, type])).toEqual([
      ['explicitModel', 'PublicSize'],
      ['sizeModel', 'PublicSize']
    ]);
    // Only the explicitly-declared outputs remain; models no longer synthesize one.
    expect(docs.outputs.map(({ name, type }) => [name, type])).toEqual([
      ['explicitModelChange', 'PublicSize'],
      ['sizeChanged', 'PublicSize']
    ]);
  });

  it('should extract outputs info', () => {
    const outDocs = apiDoc(['./scripts/api-doc-test-cases/directives-with-outputs.ts']).Foo.outputs;

    expect(outDocs.length).toBe(2);

    expect(outDocs[0].name).toBe('myEvent');
    expect(outDocs[0].description).toBe('<p>Desc</p>');
    expect(outDocs[0].type).toBe('void');

    expect(outDocs[1].name).toBe('myMappedEvent');
    expect(outDocs[1].type).toBe('void');
  });

  it('should extract public methods info', () => {
    const methodDocs = apiDoc(['./scripts/api-doc-test-cases/directives-with-methods.ts']).Foo.methods;

    expect(methodDocs.map((m) => m.name)).toEqual(['fooMethod', 'openAsync', 'computeValue']);

    expect(methodDocs[0].name).toBe('fooMethod');
    expect(methodDocs[0].description).toBe('<p>Use this one to produce foo!</p>');
    expect(methodDocs[0].args.length).toBe(3);
    expect(methodDocs[0].args[0].name).toBe('arg1');
    expect(methodDocs[0].args[0].type).toBe('string');
    expect(methodDocs[0].args[1].name).toBe('arg2');
    expect(methodDocs[0].args[1].type).toBe('any');
    expect(methodDocs[0].args[2].name).toBe('arg3');
    expect(methodDocs[0].args[2].type).toBe('number');

    // Return types with no explicit annotation are inferred from the signature.
    expect(methodDocs[1].returnType).toBe('Promise<void>');
    expect(methodDocs[2].returnType).toBe('number');
  });

  it('should not extract public methods info when annotated with @internal', () => {
    const methodDocs = apiDoc(['./scripts/api-doc-test-cases/component-with-internal-methods.ts']).Foo.methods;

    expect(methodDocs.length).toBe(0);
  });

  it('should extract documentation from services', () => {
    const serviceDocs = apiDoc(['./scripts/api-doc-test-cases/services-with-methods.ts']).ModalService;

    expect(serviceDocs.fileName).toBe('./scripts/api-doc-test-cases/services-with-methods.ts');
    expect(serviceDocs.className).toBe('ModalService');
    expect(serviceDocs.description).toBe('<p>A service to open modals</p>');
    expect(serviceDocs.methods.length).toBe(2);

    expect(serviceDocs.methods[0].name).toBe('open');
    expect(serviceDocs.methods[0].description).toBe('<p>A method to open a modal</p>');
    expect(serviceDocs.methods[0].args.length).toBe(2);
    expect(serviceDocs.methods[0].returnType).toBe('Promise<any>');

    expect(serviceDocs.methods[1].name).toBe('isOpen');
    expect(serviceDocs.methods[1].description).toBe('<p>Checks if a modal is open</p>');
    expect(serviceDocs.methods[1].args.length).toBe(0);
    expect(serviceDocs.methods[1].returnType).toBe('boolean');
  });

  it('should extract documentation of properties from services', () => {
    const serviceDocs = apiDoc(['./scripts/api-doc-test-cases/services-with-properties.ts']).ProgressbarConfig;

    expect(serviceDocs.properties.length).toBe(3);

    expect(serviceDocs.properties[0].name).toBe('foo');
    expect(serviceDocs.properties[0].description).toBe('<p>Voluntarily left without a default value.</p>');
    expect(serviceDocs.properties[0].type).toBe('string | undefined');
    expect(serviceDocs.properties[0].defaultValue).toBeUndefined();

    expect(serviceDocs.properties[1].name).toBe('max');
    expect(serviceDocs.properties[1].description).toBe('<p>Maximal value to be displayed in the progressbar.</p>');
    expect(serviceDocs.properties[1].type).toBe('number');
    expect(serviceDocs.properties[1].defaultValue).toBe('100');

    expect(serviceDocs.properties[2].name).toBe('noDescriptionButStillExtract');
    expect(serviceDocs.properties[2].description).toBe('');
    expect(serviceDocs.properties[2].type).toBe('string');
    expect(serviceDocs.properties[2].defaultValue).toBe("'sth'");
  });

  it('should document both @Injectable() and @Service() decorated classes as services', () => {
    const docs = apiDoc(['./scripts/api-doc-test-cases/services-injectable-and-service.ts']);

    expect(docs.LegacyService.type).toBe('Service');
    expect(docs.LegacyService.methods.map((m) => m.name)).toEqual(['doLegacy']);

    expect(docs.ModernService.type).toBe('Service');
    expect(docs.ModernService.methods.map((m) => m.name)).toEqual(['doModern']);
  });

  it('includes provider and injection helpers when the config is an interface', () => {
    const docs = apiDoc(['./scripts/api-doc-test-cases/interface-config.ts']);
    expect(Object.keys(docs)).toEqual(['CalendarConfig']);
    expect(docs.CalendarConfig.type).toBe('Configuration');
    expect(docs.CalendarConfig.properties.map((p) => p.name)).toEqual(['label']);
    expect(docs.CalendarConfig.methods.map((m) => m.name)).toEqual(['provideCalendarConfig', 'injectCalendarConfig']);
  });

  it('should document a config (detected by the provideDfComponentConfig marker, not filename)', () => {
    const docs = apiDoc(['./scripts/api-doc-test-cases/widget-config-marker.ts']);

    // One entry, named after the config type alias, typed Configuration.
    expect(Object.keys(docs)).toEqual(['WidgetConfig']);
    const config = docs.WidgetConfig;
    expect(config.type).toBe('Configuration');
    expect(config.description).toBe('<p>Configuration options supported by <code>provideWidgetConfig</code>.</p>');

    // Only documented, callable exports become methods; the config-key const and the
    // @internal helper are excluded.
    expect(config.methods.map((m) => m.name)).toEqual(['provideWidgetConfig', 'injectWidgetConfig']);

    const provide = config.methods.find((m) => m.name === 'provideWidgetConfig');
    expect(provide.args.map((a: { name: string }) => a.name)).toEqual(['config']);
    expect(provide.args[0].type).toBe('Partial<WidgetConfig> | undefined');
    expect(provide.description).toBe('<p>Provides the widget configuration.</p>');

    // The `@example` block is extracted as { language, code }. The `@Component` decorator
    // is read verbatim from the raw JSDoc — no `\@` escaping needed and none leaks through.
    expect(provide.examples.length).toBe(1);
    expect(provide.examples[0].language).toBe('ts');
    expect(provide.examples[0].code).toContain('@Component({');
    expect(provide.examples[0].code).not.toContain('\\@');
    expect(provide.examples[0].code).toContain('export class MyComponent {}');

    // The config's Pick'd properties are resolved (type + JSDoc from the props
    // interface), sorted by name; the @internal picked member is excluded.
    expect(config.properties.map((p: { name: string }) => p.name)).toEqual(['animated', 'ariaLabel']);
    const animated = config.properties.find((p: { name: string }) => p.name === 'animated');
    expect(animated.type).toBe('boolean');
    expect(animated.description).toBe('<p>Whether the widget animates.</p>');
    // The `@defaultValue` is carried through, so a directive input backed by this config
    // property still shows its default (rather than blank) on the API page.
    expect(animated.defaultValue).toBe('true');
  });

  it('should extract documentation from interfaces', () => {
    const interfaceDocs = apiDoc(['./scripts/api-doc-test-cases/interface-with-properties.ts']).NgbModalOptions;

    expect(interfaceDocs.className).toBe('NgbModalOptions');
    expect(interfaceDocs.description).toBe('<p>Represent options available when opening new modal windows.</p>');
    expect(interfaceDocs.properties.length).toBe(3);

    expect(interfaceDocs.properties[0].name).toBe('backdrop');
    expect(interfaceDocs.properties[0].description).toContain(
      'Weather a backdrop element should be created for a given modal (true by default)'
    );
    expect(interfaceDocs.properties[0].description).toContain(
      `Alternatively, specify &#39;static&#39; for a backdrop which doesn&#39;t close the modal on click.`
    );
    expect(interfaceDocs.properties[0].type).toBe('boolean | "static" | undefined');
    expect(interfaceDocs.properties[0].defaultValue).toBeUndefined();

    expect(interfaceDocs.properties[1].name).toBe('keyboard');
    expect(interfaceDocs.properties[1].description).toBe(
      '<p>Weather to close the modal when escape key is pressed (true by default).</p>'
    );
    expect(interfaceDocs.properties[1].type).toBe('boolean | undefined');
    expect(interfaceDocs.properties[1].defaultValue).toBeUndefined();

    expect(interfaceDocs.properties[2].name).toBe('size');
    expect(interfaceDocs.properties[2].description).toBe('<p>Size of a new modal window.</p>');
    expect(interfaceDocs.properties[2].type).toBe('"sm" | "lg" | undefined');
    expect(interfaceDocs.properties[2].defaultValue).toBeUndefined();
  });

  it('should extract method documentation from interfaces', () => {
    const interfaceDocs = apiDoc(['./scripts/api-doc-test-cases/interface-with-methods.ts']).SomeInterface;

    expect(interfaceDocs.className).toBe('SomeInterface');
    expect(interfaceDocs.description).toBe('<p>Some interface</p>');
    expect(interfaceDocs.methods.length).toBe(1);

    expect(interfaceDocs.methods[0].name).toBe('foo');
    expect(interfaceDocs.methods[0].description).toContain('does something');
    expect(interfaceDocs.methods[0].returnType).toBe('void');
  });

  it('should extract documentation from documented classes', () => {
    const classDocs = apiDoc(['./scripts/api-doc-test-cases/class-with-doc.ts']).DocumentedFoo;

    expect(classDocs.className).toBe('DocumentedFoo');
    expect(classDocs.description).toBe('<p>This is a documented foo</p>');

    expect(classDocs.properties.length).toBe(2);

    expect(classDocs.properties[0].name).toBe('bar');
    expect(classDocs.properties[0].description).toContain('the bar');
    expect(classDocs.properties[0].type).toBe('string | undefined');

    expect(classDocs.properties[1].name).toBe('componentInstance');
    expect(classDocs.properties[1].description).toContain('A getter');
    expect(classDocs.properties[1].type).toBe('any');

    expect(classDocs.methods.length).toBe(1);

    expect(classDocs.methods[0].name).toBe('someMethod');
    expect(classDocs.methods[0].description).toContain('some method');
    expect(classDocs.methods[0].returnType).toBe('void');
  });

  it('should extract deprecation information', () => {
    const docs = apiDoc(['scripts/api-doc-test-cases/release-deprecation.ts']);

    expect(docs.NgbDirective.deprecated).toEqual({ version: '2.0.0', description: '2.0.0 description' });
    expect(docs.NgbComponent.deprecated).toEqual({ version: '2.0.0', description: '2.0.0 description' });
    expect(docs.NgbService.deprecated).toEqual({ version: '2.0.0', description: '2.0.0 description' });
    expect(docs.NgbClass.deprecated).toEqual({ version: '2.0.0', description: '2.0.0 description' });
    expect(docs.NgbInterface.deprecated).toEqual({ version: '2.0.0', description: '2.0.0 description' });

    expect(docs.NgbDirective.inputs[0].deprecated).toEqual({
      version: '2.0.0',
      description: 'input was deprecated in 2.0.0, use blah instead'
    });
    expect(docs.NgbDirective.outputs[0].deprecated).toEqual({
      version: '2.0.0',
      description: 'output was deprecated in 2.0.0, use blah instead'
    });
    expect(docs.NgbDirective.properties[0].deprecated).toEqual({ version: '2.0.0', description: '2.0.0 description' });
    expect(docs.NgbDirective.methods[0].deprecated).toEqual({ version: '2.0.0', description: '2.0.0 description' });
  });

  it('should extract feature introduction information', () => {
    const docs = apiDoc(['scripts/api-doc-test-cases/release-features.ts']);

    expect(docs.NgbDirective.since).toEqual({ version: '2.0.0', description: '' });
    expect(docs.NgbComponent.since).toEqual({ version: '2.0.0', description: '' });
    expect(docs.NgbService.since).toEqual({ version: '2.0.0', description: '' });
    expect(docs.NgbClass.since).toEqual({ version: '2.0.0', description: '' });
    expect(docs.NgbInterface.since).toEqual({ version: '2.0.0', description: '' });

    expect(docs.NgbDirective.inputs[0].since).toEqual({ version: '2.0.0', description: '' });
    expect(docs.NgbDirective.outputs[0].since).toEqual({ version: '2.0.0', description: '' });
    expect(docs.NgbDirective.properties[0].since).toEqual({ version: '2.0.0', description: '' });
    expect(docs.NgbDirective.methods[0].since).toEqual({ version: '2.0.0', description: '' });
  });

  it('should split the version off prose when @since precedes the description', () => {
    const docs = apiDoc(['scripts/api-doc-test-cases/directives-with-tag-before-description.ts']);
    const byName = (name: string) => docs.Foo.inputs.find((i) => i.name === name);

    // `@since 21.1.0\n\nFlag ...`: version must stay bare, prose flows into description.
    expect(byName('disableAutoScroll').since).toEqual({
      version: '21.1.0',
      description: 'Flag to disable the automatic scroll to the active link.'
    });
    // Single-line `@since 1.2.3 <prose>` is split on the first space too.
    expect(byName('inline').since).toEqual({
      version: '1.2.3',
      description: 'Single-line prose right after the version.'
    });
  });

  it('should extract class and interface type parameters', () => {
    const docs = apiDoc(['scripts/api-doc-test-cases/type-parameters.ts']);

    expect(docs.NoParameterComponent.typeParameter).toBeUndefined();
    expect(docs.ParameterComponent.typeParameter).toEqual('C');
    expect(docs.NoParameterInterface.typeParameter).toBeUndefined();
    expect(docs.ParameterInterface.typeParameter).toEqual('I = NoParameterInterface');
    expect(docs.NoParameterService.typeParameter).toBeUndefined();
    expect(docs.ParameterService.typeParameter).toEqual('S = number');
  });

  it('should convert {@link} tags to HTML', () => {
    const docs = apiDoc(['scripts/api-doc-test-cases/interface-with-links.ts']);
    const props = docs.WithLinks.properties;

    const byName = (name: string) => props.find((p) => p.name === name);

    // --- Single link scenarios ---

    // URL with label
    expect(byName('urlLinkWithLabel').description).toBe(
      `<p>See <a target='_blank' href="https://angular.dev/api/core/Signal">Signal</a> for more info.</p>`
    );

    // URL without label
    expect(byName('urlLinkWithoutLabel').description).toBe(
      `<p>See <a target='_blank' href="https://angular.dev/api/core/Signal">https://angular.dev/api/core/Signal</a> for more info.</p>`
    );

    // Resolved ref with label — no component name deducible, falls back to <code>
    expect(byName('resolvedRefWithLabel').description).toBe('<p>Uses <code>the other class</code> internally.</p>');

    // Resolved ref without label — no component name deducible, falls back to <code>
    expect(byName('resolvedRefWithoutLabel').description).toBe(
      '<p>References <code>SomeOtherClass</code> directly.</p>'
    );

    // Unresolved ref with label
    expect(byName('unresolvedRefWithLabel').description).toBe('<p>Uses <code>the unknown class</code> internally.</p>');

    // Unresolved ref without label
    expect(byName('unresolvedRefWithoutLabel').description).toBe(
      '<p>References <code>UnknownClass</code> directly.</p>'
    );

    // Class-level description — no component name deducible, falls back to <code>
    expect(docs.WithLinks.description).toBe('<p>An interface with <code>SomeOtherClass</code> reference.</p>');

    // --- Multiple links in the same comment ---

    // Multiple resolved refs (one with label, one without) — no component name deducible
    expect(byName('multipleResolvedRefs').description).toBe(
      '<p>Uses <code>the other class</code> and <code>AnotherClass</code> together.</p>'
    );

    // Multiple URL links
    expect(byName('multipleUrlLinks').description).toBe(
      `<p>See <a target='_blank' href="https://angular.dev/api/core/Signal">Signal</a> and <a target='_blank' href="https://angular.dev/api/core/WritableSignal">WritableSignal</a> for more info.</p>`
    );

    // Mixed URL and ref links — resolved ref has no component name, falls back to <code>
    expect(byName('mixedLinks').description).toBe(
      `<p>Combines <a target='_blank' href="https://angular.dev/api/core/Signal">Signal</a> with <code>the other class</code> reference.</p>`
    );

    // --- design-factory.amadeus.net links should become relative ---

    // DF link with label — href stripped to relative path, no target='_blank' since it's internal
    expect(byName('dfLinkWithLabel').description).toBe(
      `<p>See <a href="components/button">Button</a> for details.</p>`
    );

    // DF link without label — href stripped to relative path, no target='_blank' since it's internal
    expect(byName('dfLinkWithoutLabel').description).toBe(
      `<p>See <a href="components/button">https://design-factory.amadeus.net/components/button</a> for details.</p>`
    );
  });

  it('should convert resolved {@link} tags to component API links when file is under a component path', () => {
    const docs = apiDoc([
      'scripts/api-doc-test-cases/projects/angular/components/src/mywidget/interface-with-links.ts'
    ]);
    const props = docs.WithComponentLinks.properties;

    const byName = (name: string) => props.find((p) => p.name === name);

    // Resolved ref with label — generates link to component API page, no target='_blank' since it's internal
    expect(byName('resolvedRefWithLabel').description).toBe(
      `<p>Uses <a href="components/mywidget/api#SomeOtherClass">the other class</a> internally.</p>`
    );

    // Resolved ref without label — no target='_blank' since it's internal
    expect(byName('resolvedRefWithoutLabel').description).toBe(
      `<p>References <a href="components/mywidget/api#SomeOtherClass">SomeOtherClass</a> directly.</p>`
    );

    // Class-level description — no target='_blank' since it's internal
    expect(docs.WithComponentLinks.description).toBe(
      `<p>An interface with <a href="components/mywidget/api#SomeOtherClass">SomeOtherClass</a> reference.</p>`
    );
  });

  describe('input aliases and @Input accessors', () => {
    it('should report signal input aliases as the public input name', () => {
      const docs = apiDoc(['./scripts/api-doc-test-cases/directives-with-input-aliases.ts']).Foo;
      const names = docs.inputs.map((i) => i.name);

      // Aliases replace the property name; plain inputs keep theirs.
      expect(names).toEqual(['dfDisabled', 'dfTooltip', 'dfUse', 'required', 'size']);

      const aliased = docs.inputs.find((i) => i.name === 'dfTooltip');
      expect(aliased.type).toBe('string | undefined');
      expect(aliased.description).toBe('<p>Aliased input declared with a default and an options object.</p>');

      const required = docs.inputs.find((i) => i.name === 'dfUse');
      expect(required.type).toBe('string');
      // A required input has no default; its options object must not be read as one.
      expect(required.defaultValue).toBeUndefined();
      // `input.required(...)` is flagged; plain inputs are not.
      expect(required.required).toBe(true);
      expect(docs.inputs.find((i) => i.name === 'dfTooltip').required).toBe(false);
    });

    it('should not document ECMAScript #private fields', () => {
      const docs = apiDoc(['./scripts/api-doc-test-cases/directives-with-input-aliases.ts']).Foo;

      expect(docs.properties.find((p) => p.name === '#internalState')).toBeUndefined();
      expect(docs.properties.some((p) => p.name.startsWith('#'))).toBe(false);
    });

    it('should treat a classic @Input() accessor pair as an input', () => {
      const docs = apiDoc(['./scripts/api-doc-test-cases/directives-with-input-aliases.ts']).Foo;

      const required = docs.inputs.find((i) => i.name === 'required');
      expect(required).toBeDefined();
      expect(required.type).toBe('boolean');
      // It must not also leak into properties.
      expect(docs.properties.find((p) => p.name === 'required')).toBeUndefined();
    });
  });

  it('should report models in their own bucket, using the alias for aliased models', () => {
    const docs = apiDoc(['./scripts/api-doc-test-cases/directives-with-model-outputs.ts']).Foo;

    // Models are not split into inputs; the aliased model uses its public alias.
    expect(docs.inputs).toEqual([]);
    expect(docs.models.map((m) => m.name)).toEqual(['checked', 'value']);
    // The standalone explicit output stays in outputs, independent of the models.
    expect(docs.outputs.map((o) => o.name)).toEqual(['value']);
  });

  describe('member folding', () => {
    it('should fold inputs/outputs/methods/properties inherited through the whole extends chain', () => {
      const docs = apiDoc(['scripts/api-doc-test-cases/directives-with-inheritance.ts']);

      // Both @internal base classes in the chain are suppressed from the output.
      expect(docs.BaseWidget).toBeUndefined();
      expect(docs.RootWidget).toBeUndefined();
      expect(Object.keys(docs)).toEqual(['ConcreteWidget']);

      const widget = docs.ConcreteWidget;

      // Own + base + transitive root inputs, sorted by name.
      expect(widget.inputs.map((i) => i.name)).toEqual(['baseInput', 'ownInput', 'rootInput']);
      // Inherited outputs are folded in.
      expect(widget.outputs.map((o) => o.name)).toEqual(['baseEvent']);
      // Properties fold across the chain too (base + transitive root), sorted by name.
      expect(widget.properties.map((p) => p.name)).toEqual(['baseProperty', 'rootProperty']);
      // Methods: own first, then inherited (methods are not sorted).
      expect(widget.methods.map((m) => m.name)).toEqual(['ownMethod', 'baseMethod']);
    });

    it('should preserve type/defaultValue/since on folded base members', () => {
      const widget = apiDoc(['scripts/api-doc-test-cases/directives-with-inheritance.ts']).ConcreteWidget;

      const baseInput = widget.inputs.find((i) => i.name === 'baseInput');
      expect(baseInput.type).toBe('boolean');
      expect(baseInput.defaultValue).toBe('false');

      const baseMethod = widget.methods.find((m) => m.name === 'baseMethod');
      expect(baseMethod.since).toEqual({ version: '2.0.0', description: '' });
    });

    it('should fold only the allow-listed hostDirectives inputs/outputs and hide @internal host classes', () => {
      const docs = apiDoc(['scripts/api-doc-test-cases/directives-with-host-directives.ts']);

      // @internal host directive classes are hidden; only the composed component remains.
      expect(docs.VisualHost).toBeUndefined();
      expect(docs.NativeHost).toBeUndefined();
      expect(Object.keys(docs)).toEqual([
        'ComposedButton',
        'DisabledLink',
        'PlainDisabledLink',
        'InheritedDisabledLink'
      ]);

      const button = docs.ComposedButton;

      // Only the allow-listed inputs are folded; `hidden` is excluded. Aliased
      // host-directive entries are exposed under their public alias.
      expect(button.inputs.map((i) => i.name)).toEqual(['dfTransparent', 'disabled', 'variant']);
      // Allow-listed output is folded and renamed to its alias.
      expect(button.outputs.map((o) => o.name)).toEqual(['dfVariantChange']);

      const variant = button.inputs.find((i) => i.name === 'variant');
      expect(variant.type).toBe("'primary' | 'neutral'");
      expect(variant.defaultValue).toBe("'primary'");
    });

    it('should hide defaultValue for a single boolean input exposed by a directive', () => {
      const docs = apiDoc(['scripts/api-doc-test-cases/directives-with-host-directives.ts']);
      const link = docs.DisabledLink;

      expect(link.inputs.map((i) => i.name)).toEqual(['dfDisabledLink']);
      expect(link.inputs[0].type).toBe('boolean');
      expect(link.inputs[0].defaultValue).toBeUndefined();
    });

    it('should keep defaultValue for a single boolean input when no boolean transform is used', () => {
      const docs = apiDoc(['scripts/api-doc-test-cases/directives-with-host-directives.ts']);
      const link = docs.PlainDisabledLink;

      expect(link.inputs.map((i) => i.name)).toEqual(['dfPlainDisabledLink']);
      expect(link.inputs[0].type).toBe('boolean');
      expect(link.inputs[0].defaultValue).toBe('false');
    });

    it('should fold allow-listed members inherited by a host directive', () => {
      const docs = apiDoc(['scripts/api-doc-test-cases/directives-with-host-directives.ts']);
      const link = docs.InheritedDisabledLink;

      expect(link.inputs.map((i) => i.name)).toEqual(['dfInheritedDisabledLink']);
      expect(link.inputs[0].type).toBe('boolean');
      expect(link.inputs[0].description).toBe('<p>Inherited host input.</p>');
      expect(link.outputs.map((o) => o.name)).toEqual(['dfInheritedDisabledLinkChange']);
      expect(link.outputs[0].type).toBe('boolean');
      expect(link.outputs[0].description).toBe('<p>Inherited host output.</p>');
    });

    it('should keep the host/derived own member when a name collides with an inherited one', () => {
      const docs = apiDoc(['scripts/api-doc-test-cases/directives-with-collision.ts']);
      const widget = docs.CollidingWidget;

      const value = widget.inputs.filter((i) => i.name === 'value');
      // No duplicate, and the own description/default win.
      expect(value.length).toBe(1);
      expect(value[0].description).toBe('<p>Own value.</p>');
      expect(value[0].defaultValue).toBe('1');
    });
  });
}, 10_000);
