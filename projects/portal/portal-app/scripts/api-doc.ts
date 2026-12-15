import {
  CallExpression,
  canHaveDecorators,
  canHaveModifiers,
  ClassDeclaration,
  ClassElement,
  createProgram,
  Declaration,
  DeclarationName,
  Decorator,
  displayPartsToString,
  Expression,
  getCombinedModifierFlags,
  getDecorators,
  getJSDocCommentsAndTags,
  getModifiers,
  InterfaceDeclaration,
  isArrayLiteralExpression,
  isCallExpression,
  isClassDeclaration,
  isIdentifier,
  isInterfaceDeclaration,
  isJSDoc,
  isMethodDeclaration,
  isMethodSignature,
  isNumericLiteral,
  isObjectLiteralExpression,
  isPropertyAccessExpression,
  isPropertyAssignment,
  isPropertyDeclaration,
  isStringLiteral,
  isTypeAliasDeclaration,
  isVariableStatement,
  JSDocLinkDisplayPart,
  MethodDeclaration,
  MethodSignature,
  ModifierFlags,
  ModuleResolutionKind,
  Node,
  NodeArray,
  Program,
  PropertyDeclaration,
  Statement,
  Symbol,
  SymbolDisplayPart,
  SyntaxKind,
  Type,
  TypeAliasDeclaration,
  TypeChecker,
  TypeElement,
  TypeParameterDeclaration,
  TypeReference,
  VariableDeclaration
} from 'typescript';

import { marked, Renderer, type Tokens } from 'marked';

import { foldInheritedMembers } from './fold-members';
import { byName } from './api-doc-types';
import type { ApiEntry, Example, HostDirectiveMemberRef, HostDirectiveRef, Member } from './api-doc-types';

class CustomRenderer extends Renderer {
  link(link: Tokens.Link) {
    // keep design-factory.amadeus.net links as relative links (relative to the <base> tag),
    // so that it works in all environments (local, PR, int and prod):
    link.href = link.href.replace(/^https:\/\/design-factory\.amadeus\.net\//, '');
    const html = super.link(link);
    // only open external links in a new window:
    if (/^https?:\/\//.test(link.href)) {
      return html.replace('<a ', "<a target='_blank' ");
    }
    return html;
  }
}
const renderer = new CustomRenderer();

function formatLink(ref: string, label?: string): string {
  if (/^https?:\/\//.test(ref)) {
    return `[${label || ref}](${ref})`;
  }
  return `\`${label || ref}\``;
}

function componentNameFromFile(fileName: string): string | undefined {
  const normalized = fileName.replaceAll('\\', '/');
  const match = /projects\/angular\/components\/src\/([^/]+)\//.exec(normalized);
  return match ? match[1] : undefined;
}

function formatSymbolLink(jsdocLink: JSDocLinkDisplayPart, label?: string): string {
  if (jsdocLink.target) {
    const componentName = componentNameFromFile(jsdocLink.target.fileName);
    if (componentName) {
      return `[${label || jsdocLink.text}](components/${componentName}/api#${jsdocLink.text})`;
    }
  }
  return `\`${label || jsdocLink.text}\``;
}

function displayPartsToMarkdown(parts: SymbolDisplayPart[]): string {
  let result = '';
  let jsdocLink: JSDocLinkDisplayPart | undefined;

  for (const part of parts) {
    switch (part.kind) {
      case 'link':
        // Closing "}" of a link group — flush if we have a jsdocLink without a following linkText
        if (part.text === '}' && jsdocLink) {
          result += formatSymbolLink(jsdocLink);
          jsdocLink = undefined;
        }
        break;
      case 'linkName':
        // Resolved reference — store it; a linkText with the label may follow
        jsdocLink = part as JSDocLinkDisplayPart;
        break;
      case 'linkText':
        if (jsdocLink) {
          // Resolved reference with a label (jsdocLink was set before this linkText)
          result += formatSymbolLink(jsdocLink, part.text.trim());
          jsdocLink = undefined;
        } else {
          // Unresolved reference — ref and optional label are in a single string
          const trimmed = part.text.trim();
          const spaceIndex = trimmed.indexOf(' ');
          const ref = spaceIndex === -1 ? trimmed : trimmed.substring(0, spaceIndex);
          const label = spaceIndex === -1 ? undefined : trimmed.substring(spaceIndex + 1).trim();
          result += formatLink(ref, label);
        }
        break;
      default:
        result += part.text;
        break;
    }
  }
  return result;
}

function displayPartsToHtml(displayParts: SymbolDisplayPart[]): string {
  return (marked(displayPartsToMarkdown(displayParts), { gfm: true, renderer }) as string).trim();
}

const ANGULAR_LIFECYCLE_METHODS = [
  'ngOnInit',
  'ngOnChanges',
  'ngDoCheck',
  'ngOnDestroy',
  'ngAfterContentInit',
  'ngAfterContentChecked',
  'ngAfterViewInit',
  'ngAfterViewChecked',
  'writeValue',
  'registerOnChange',
  'registerOnTouched',
  'setDisabledState'
];

const ANGULAR_INPUT_TYPE = 'InputSignal';
const ANGULAR_MODEL_TYPE = 'ModelSignal';
const ANGULAR_OUTPUT_TYPE = 'OutputEmitterRef';
const ANGULAR_WRAPPED_TYPES = [ANGULAR_INPUT_TYPE, ANGULAR_MODEL_TYPE, ANGULAR_OUTPUT_TYPE];

function hasNoJSDoc(member: Node, typeChecker: TypeChecker): boolean {
  const symbol = (member as Node & { symbol?: Symbol }).symbol;
  if (!symbol) {
    return true;
  }
  const jsDoc = displayPartsToString(symbol.getDocumentationComment(typeChecker));
  return jsDoc.trim().length === 0;
}

function isInternalMember(member: Node): boolean {
  const jsDocNodes = (member as Node & { jsDoc?: { tags?: { tagName: { text: string } }[] }[] }).jsDoc ?? [];
  return jsDocNodes.some((doc) => doc.tags?.some((tag) => tag.tagName.text === 'internal') ?? false);
}

function isAngularLifecycleHook(methodName: string): boolean {
  return ANGULAR_LIFECYCLE_METHODS.includes(methodName);
}

function isPrivate(member: Node): boolean {
  // Catches both the `private` keyword and the ECMAScript `#name` private field syntax.
  const name = (member as Node & { name?: Node }).name;
  if (name?.kind === SyntaxKind.PrivateIdentifier) {
    return true;
  }
  return (getCombinedModifierFlags(member as Declaration) & ModifierFlags.Private) !== 0;
}

function isProtected(member: Node): boolean {
  return (getCombinedModifierFlags(member as Declaration) & ModifierFlags.Protected) !== 0;
}

function isPrivateOrProtectedOrInternal(member: Node, typeChecker: TypeChecker): boolean {
  return isPrivate(member) || isProtected(member) || hasNoJSDoc(member, typeChecker) || isInternalMember(member);
}

function getJsDocTagText(symbol: Symbol, tagName: string): string | undefined {
  const tag = symbol?.getJsDocTags().find((el) => el.name === tagName);
  return tag?.text
    ?.map((part) => part.text)
    .join('')
    .trim();
}

/**
 * An `@example` whose body is a fenced code block, e.g. `` ```ts … ``` ``. Captures the
 * fence info string (the language) and the fenced lines (the code). Matched against the
 * raw JSDoc text — see {@link getExamples} for why the raw text is used.
 */
const EXAMPLE_FENCE = /@example[ \t]*\r?\n```([\w-]*)\r?\n([\s\S]*?)\r?\n```/g;

/**
 * Strip the `/** … * /` framing and the leading ` * ` of each line from a raw JSDoc
 * comment, leaving the comment body as the author wrote it.
 */
function jsDocBody(comment: string): string {
  return comment
    .replace(/^\s*\/\*\*\s*\r?\n?/, '')
    .replace(/\r?\n?\s*\*\/\s*$/, '')
    .split('\n')
    .map((line) => line.replace(/^\s*\* ?/, ''))
    .join('\n');
}

/**
 * Read the `@example` JSDoc blocks of a symbol as `{ language, code }` pairs, so the
 * portal can syntax-highlight them. Each example body is a markdown code fence
 * (```` ```ts … ``` ````): the info string is the language and the fenced lines are the
 * code.
 *
 * This reads the symbol's *raw* JSDoc comment rather than `symbol.getJsDocTags()`. The
 * TypeScript JSDoc parser treats a line that starts with `@` (e.g. a `@Component`
 * decorator) as the start of a new tag, which truncates the example. Parsing the raw
 * comment instead lets authors write decorators verbatim — no `\@` escaping needed.
 * Returns undefined when there is no example.
 */
function getExamples(symbol: Symbol | undefined): Example[] | undefined {
  const examples: Example[] = [];
  for (const declaration of symbol?.getDeclarations() ?? []) {
    for (const doc of getJSDocCommentsAndTags(declaration).filter(isJSDoc)) {
      const body = jsDocBody(doc.getFullText());
      for (const [, language, code] of body.matchAll(EXAMPLE_FENCE)) {
        examples.push({ language: language || 'ts', code });
      }
    }
  }
  return examples.length > 0 ? examples : undefined;
}

const KEYWORD_DEFAULT_VALUES = new Set(['true', 'false', 'null', 'undefined']);

/** Strip one wrapping layer of the given delimiter, if the value is wrapped in it. */
function stripWrapper(value: string, ...delimiters: string[]): string {
  const first = value[0];
  if (value.length >= 2 && delimiters.includes(first) && value.endsWith(first)) {
    return value.slice(1, -1);
  }
  return value;
}

/**
 * A default-value token renders bare (no surrounding quotes) when it is a keyword,
 * a number, an expression (array/object/arrow) or a dotted member reference
 * (e.g. `document.body`); anything else is treated as a string value.
 */
function isBareDefaultValue(core: string): boolean {
  return (
    KEYWORD_DEFAULT_VALUES.has(core) ||
    /^-?\d/.test(core) ||
    /^[([{]/.test(core) ||
    core.includes('=>') ||
    /^[A-Za-z_$][\w$]*(\.[\w$]+)+$/.test(core)
  );
}

/**
 * Read a `@defaultValue` tag and normalize it to canonical source form. Authors wrap
 * the value inconsistently (`` `true` ``, `'false'`, `` `'md'` ``): strip the markdown
 * backtick and any quote wrapper to get the core token, then re-quote so string values
 * are single-quoted (`'md'`) while keywords, numbers and expressions stay bare
 * (`false`, `2`, `() => ''`).
 */
function getJsDocDefaultValue(symbol: Symbol): string | undefined {
  const raw = getJsDocTagText(symbol, 'defaultValue');
  if (raw === undefined) {
    return undefined;
  }
  const core = stripWrapper(stripWrapper(raw, '`'), "'", '"');
  return isBareDefaultValue(core) ? core : `'${core}'`;
}

interface ReleaseTag {
  version: string;
  description: string;
}

interface JsDocTags {
  deprecated?: ReleaseTag;
  since?: ReleaseTag;
  internal?: boolean;
  defaultValue?: string;
}

function getJsDocTags(symbol: Symbol | undefined): JsDocTags {
  const tags: JsDocTags = {};
  if (!symbol) {
    return tags;
  }
  for (const el of symbol.getJsDocTags()) {
    if (el.name === 'internal') {
      tags.internal = true;
    } else if (el.name === 'defaultValue') {
      tags.defaultValue = getJsDocDefaultValue(symbol);
    } else if (el.name === 'since') {
      // Split on the first whitespace run (not just a space) so a version followed
      // by a newline + prose — e.g. `@since 21.1.0\n\nFlag to ...` — keeps the bare
      // version in `version` and the rest in `description`.
      const text = (el.text?.[0]?.text ?? '').trim();
      const splitIndex = text.search(/\s/);
      const version = splitIndex === -1 ? text : text.slice(0, splitIndex);
      const description = splitIndex === -1 ? '' : text.slice(splitIndex + 1).trim();
      tags[el.name] = { version, description };
    } else if (el.name === 'deprecated') {
      const text = (el.text?.[0]?.text ?? '').trim();
      const version = text.match(/\d+\.\d+(\.\d+)?/)?.[0] ?? '';
      const description = text;
      tags[el.name] = { version, description };
    }
  }
  return tags;
}

function getTypeParameter(program: Program, declaration: Node): string | undefined {
  const checker = program.getTypeChecker();
  // getting type of 'Class <T = number>'
  const type = checker.getTypeAtLocation(declaration) as Type & { typeParameters?: readonly Type[] };

  // checking if '<...>' part is present
  if (!type.typeParameters || type.typeParameters.length === 0) {
    return undefined;
  }

  // getting 'T' parameter from declaration
  const parameter = type.typeParameters[0].symbol;
  let parameterString = parameter.getName();

  // checking if there is a default type value (ex. '= number')
  const parameterDeclaration = parameter.getDeclarations()?.[0] as TypeParameterDeclaration | undefined;
  if (parameterDeclaration?.default) {
    const defaultType = checker.getTypeAtLocation(parameterDeclaration.default) as Type & { intrinsicName?: string };
    // default type can be 'unknown', 'error', base type (ex. 'number') or another symbol
    if (!['error', 'unknown'].includes(defaultType.intrinsicName ?? '')) {
      parameterString += defaultType.intrinsicName
        ? ` = ${defaultType.intrinsicName}`
        : ` = ${defaultType.symbol?.getName()}`;
    }
  }
  return parameterString;
}

interface InputMetadata {
  name: string;
  defaultValue: string | undefined;
  hasBooleanTransform?: boolean;
  type: string;
  description: string;
  required: boolean;
}

interface OutputMetadata {
  name: string;
  type: string;
  description: string;
}

class APIDocVisitor {
  private readonly program: Program;
  private readonly typeChecker: TypeChecker;

  constructor(fileNames: string[]) {
    // `lib.es2022.d.ts` (not the bare `es2022`) is required for the standard utility
    // types (`Pick`, `Partial`, …) to resolve; module resolution + paths let imports
    // like `@design-factory/core` load so config types built from `Pick<CoreProps>`
    // resolve to their real members instead of `any`.
    this.program = createProgram(fileNames, {
      lib: ['lib.es2022.d.ts'],
      skipLibCheck: true,
      moduleResolution: ModuleResolutionKind.Bundler,
      paths: {
        '@design-factory/core': ['./projects/components/core/src'],
        '@design-factory/core/*': ['./projects/components/core/src/*'],
        '@design-factory/angular/*': ['./projects/angular/components/src/*']
      }
    });
    this.typeChecker = this.program.getTypeChecker();
  }

  visitSourceFile(fileName: string): ApiEntry[] {
    const sourceFile = this.program.getSourceFile(fileName);

    if (!sourceFile) {
      throw new Error(`File doesn't exist: ${fileName}.`);
    }
    const exported = sourceFile.statements.filter(
      (statement) =>
        canHaveModifiers(statement) && getModifiers(statement)?.some((mod) => mod.kind === SyntaxKind.ExportKeyword)
    );

    const configTypeName = this.configTypeName(exported);
    const entries = exported.reduce<ApiEntry[]>((directivesSoFar, statement) => {
      if (isClassDeclaration(statement)) {
        return directivesSoFar.concat(this.visitClassDeclaration(fileName, statement));
      } else if (isInterfaceDeclaration(statement) && statement.name.text !== configTypeName) {
        return directivesSoFar.concat(this.visitInterfaceDeclaration(fileName, statement));
      }

      return directivesSoFar;
    }, []);

    // A DF component config exposes its public API as exported `provide*`/`inject*`
    // functions built from `provideDfComponentConfig<DfXConfig>(...)`, not as a class.
    // Detect it by that structural marker (independent of filename) and collect a
    // single Configuration entry.
    if (configTypeName) {
      entries.push(...this.visitConfigFile(fileName, exported, configTypeName));
    }
    return entries;
  }

  /** The declarations of every exported `const`/`let`/`var` in the file. */
  exportedVariableDeclarations(exported: Statement[]): VariableDeclaration[] {
    return exported.filter(isVariableStatement).flatMap((statement) => [...statement.declarationList.declarations]);
  }

  /**
   * The config type name of a file, if it defines a DF component config: the type
   * argument of an exported `provideDfComponentConfig<DfXConfig>(...)` initializer.
   * Returns undefined for any other file.
   */
  configTypeName(exported: Statement[]): string | undefined {
    const CONFIG_FACTORIES = ['provideDfComponentConfig', 'injectDfComponentConfig'];
    for (const { initializer } of this.exportedVariableDeclarations(exported)) {
      if (
        initializer &&
        isCallExpression(initializer) &&
        isIdentifier(initializer.expression) &&
        CONFIG_FACTORIES.includes(initializer.expression.text) &&
        initializer.typeArguments?.length
      ) {
        return initializer.typeArguments[0].getText();
      }
    }
    return undefined;
  }

  visitInterfaceDeclaration(fileName: string, interfaceDeclaration: InterfaceDeclaration): ApiEntry[] {
    const symbol = this.typeChecker.getSymbolAtLocation(interfaceDeclaration.name);
    const description = this.describe(symbol);
    const { deprecated, since, internal } = getJsDocTags(symbol);
    if (!description || internal) {
      return [];
    }
    const className = interfaceDeclaration.name.text;
    const typeParameter = getTypeParameter(this.program, interfaceDeclaration.name);
    const members = this.visitMembers(interfaceDeclaration.members);

    return [
      {
        fileName,
        className,
        description,
        deprecated,
        since,
        typeParameter,
        type: 'Interface',
        methods: members.methods,
        properties: members.properties
      }
    ];
  }

  /**
   * Build a single `Configuration` entry for a DF component config. The config interface
   * or type alias (e.g. `DfAccordionConfig`, identified by the `provideDfComponentConfig` marker)
   * names the entry, supplies its description and its configurable properties (resolved
   * through its `Pick<CoreProps, …>`); the exported, documented, callable `provide*`/
   * `inject*` consts become its methods. `@internal` members are skipped.
   */
  visitConfigFile(fileName: string, exported: Statement[], configTypeName: string): ApiEntry[] {
    const config = exported
      .filter((statement) => isTypeAliasDeclaration(statement) || isInterfaceDeclaration(statement))
      .find((declaration) => declaration.name.text === configTypeName);
    if (!config) {
      return [];
    }
    const configSymbol = this.typeChecker.getSymbolAtLocation(config.name);
    const configTags = getJsDocTags(configSymbol);
    if (configTags.internal) {
      return [];
    }

    const methods = this.exportedVariableDeclarations(exported)
      .map((declaration) => this.visitConfigFunction(declaration))
      .filter((method): method is Member => method !== undefined);

    return [
      {
        fileName,
        className: config.name.text,
        description: this.describe(configSymbol),
        ...configTags,
        typeParameter: getTypeParameter(this.program, config.name),
        type: 'Configuration',
        methods,
        properties: this.visitConfigProperties(config)
      }
    ];
  }

  /** Resolve inherited and picked properties as well as fields declared directly on the config. */
  visitConfigProperties(config: TypeAliasDeclaration | InterfaceDeclaration): Member[] {
    const type = this.typeChecker.getTypeAtLocation(config.name);
    const properties: Member[] = [];
    for (const property of type.getProperties()) {
      const declaration = property.getDeclarations()?.[0];
      const { internal, deprecated, since, defaultValue } = getJsDocTags(property);
      if (!declaration || internal) {
        continue;
      }
      properties.push({
        name: property.getName(),
        type: this.typeChecker.typeToString(this.typeChecker.getTypeOfSymbolAtLocation(property, declaration)),
        description: this.describe(property),
        deprecated,
        since,
        defaultValue
      });
    }
    return properties.sort(byName);
  }

  /**
   * Turn an exported config const into a method entry, if it is a documented, callable
   * function (the `provide*`/`inject*` helpers). Plain consts (config keys) and
   * `@internal` exports return undefined.
   */
  visitConfigFunction(declaration: VariableDeclaration): Member | undefined {
    const symbol = this.typeChecker.getSymbolAtLocation(declaration.name);
    if (!symbol || getJsDocTags(symbol).internal) {
      return undefined;
    }
    const signature = this.typeChecker.getTypeOfSymbolAtLocation(symbol, declaration).getCallSignatures()[0];
    const description = this.describe(symbol);
    if (!signature || !description) {
      return undefined;
    }
    const args = signature.getParameters().map((param) => ({
      name: param.getName(),
      type: this.typeChecker.typeToString(this.typeChecker.getTypeOfSymbolAtLocation(param, declaration)),
      description: this.describe(param)
    }));
    return {
      name: declaration.name.getText(),
      description,
      args,
      returnType: this.typeChecker.typeToString(signature.getReturnType()),
      examples: getExamples(symbol)
    };
  }

  visitClassDeclaration(fileName: string, classDeclaration: ClassDeclaration): ApiEntry[] {
    const name = classDeclaration.name;
    if (!name) {
      return [];
    }
    const symbol = this.typeChecker.getSymbolAtLocation(name);
    const description = this.describe(symbol);
    const { deprecated, since, internal } = getJsDocTags(symbol);
    const className = name.text;
    const typeParameter = getTypeParameter(this.program, name);
    const decorators = getDecorators(classDeclaration);
    const base = { fileName, className, description, deprecated, since };
    const members = this.visitMembers(classDeclaration.members);

    // Directive-decorated classes are always emitted, even when undocumented or
    // `@internal`, so their members can be folded onto the components that extend
    // or compose them. The `internal`/`extends`/`hostDirectives` helper fields drive
    // the folding pass and are stripped from the final output (see fold-members.ts).
    const directiveDecorator = decorators?.find((decorator) => this.isDirectiveDecorator(decorator));
    if (directiveDecorator) {
      const directiveInfo = this.visitDirectiveDecorator(directiveDecorator);
      return [
        {
          ...base,
          typeParameter,
          type: directiveInfo.type ?? 'Directive',
          selector: directiveInfo.selector,
          exportAs: directiveInfo.exportAs,
          inputs: members.inputs,
          outputs: members.outputs,
          models: members.models,
          properties: members.properties,
          methods: members.methods,
          internal: internal || !description,
          extends: this.extendsName(classDeclaration),
          hostDirectives: directiveInfo.hostDirectives
        }
      ];
    }

    // If there is no top documentation comment, consider it private, we skip it.
    if (!description || internal) {
      return [];
    }

    // A decorated class that is not a directive is only documented when it is a
    // service; any other decorated class is skipped for now.
    if (decorators) {
      if (!decorators.some((decorator) => this.isServiceDecorator(decorator))) {
        return [];
      }
      return [{ ...base, typeParameter, type: 'Service', methods: members.methods, properties: members.properties }];
    }

    return [{ ...base, type: 'Class', methods: members.methods, properties: members.properties }];
  }

  /** Name of the class this declaration `extends`, if any. */
  extendsName(classDeclaration: ClassDeclaration): string | undefined {
    for (const clause of classDeclaration.heritageClauses ?? []) {
      if (clause.token === SyntaxKind.ExtendsKeyword && clause.types.length > 0) {
        return clause.types[0].expression.getText();
      }
    }
    return undefined;
  }

  /** The decorator's identifier name, e.g. `Directive`, `Component` or `Injectable`. */
  decoratorName(decorator: Decorator): string | undefined {
    const expression = decorator.expression;
    const identifier = isCallExpression(expression) ? expression.expression : expression;
    return isIdentifier(identifier) ? identifier.text : undefined;
  }

  visitDirectiveDecorator(decorator: Decorator) {
    const type = this.decoratorName(decorator);
    const arg = isCallExpression(decorator.expression) ? decorator.expression.arguments[0] : undefined;
    if (!arg || !isObjectLiteralExpression(arg)) {
      return { selector: undefined, exportAs: undefined, hostDirectives: undefined, type };
    }

    let selector: string | undefined;
    let exportAs: string | undefined;
    let hostDirectives: HostDirectiveRef[] | undefined;
    for (const prop of arg.properties) {
      if (!isPropertyAssignment(prop)) {
        continue;
      }
      const key = prop.name.getText();
      // selector/exportAs are only read when initialized as a string literal.
      if (key === 'selector' && isStringLiteral(prop.initializer)) {
        selector = prop.initializer.text;
      } else if (key === 'exportAs' && isStringLiteral(prop.initializer)) {
        exportAs = prop.initializer.text;
      } else if (key === 'hostDirectives') {
        hostDirectives = this.visitHostDirectives(prop.initializer);
      }
    }

    return { selector, exportAs, hostDirectives, type };
  }

  /**
   * Parse a `hostDirectives` array into `{ name, inputs, outputs }` references.
   * Only the object form (`{ directive, inputs, outputs }`) carries an input/output
   * allow-list; bare directive references expose no members and are ignored.
   */
  visitHostDirectives(initializer: Expression | undefined): HostDirectiveRef[] | undefined {
    if (!initializer || !isArrayLiteralExpression(initializer)) {
      return undefined;
    }
    const refs: HostDirectiveRef[] = [];
    for (const element of initializer.elements) {
      if (!isObjectLiteralExpression(element)) {
        continue;
      }
      let name: string | undefined;
      const inputs: HostDirectiveMemberRef[] = [];
      const outputs: HostDirectiveMemberRef[] = [];
      for (const prop of element.properties) {
        if (!isPropertyAssignment(prop)) {
          continue;
        }
        const key = prop.name.getText();
        if (key === 'directive') {
          name = prop.initializer.getText();
        } else if (key === 'inputs') {
          inputs.push(...this.stringArrayHostDirectiveRefs(prop.initializer));
        } else if (key === 'outputs') {
          outputs.push(...this.stringArrayHostDirectiveRefs(prop.initializer));
        }
      }
      if (name) {
        refs.push({ name, inputs, outputs });
      }
    }
    return refs.length > 0 ? refs : undefined;
  }

  /**
   * Read hostDirectives `inputs`/`outputs` entries and split `source: alias` pairs.
   * The source name is used to find the host member and alias becomes its public name.
   */
  stringArrayHostDirectiveRefs(initializer: Expression | undefined): HostDirectiveMemberRef[] {
    if (!initializer || !isArrayLiteralExpression(initializer)) {
      return [];
    }
    return initializer.elements.filter(isStringLiteral).map((element) => {
      const [sourcePart, aliasPart] = element.text.split(':', 2);
      const source = sourcePart.trim();
      const alias = aliasPart?.trim() || undefined;
      return alias ? { source, alias } : { source };
    });
  }

  visitMembers(members: NodeArray<TypeElement | ClassElement>) {
    const inputs: Member[] = [];
    const outputs: Member[] = [];
    const models: Member[] = [];
    const methods: Member[] = [];
    const properties: Member[] = [];
    // Classic `@Input()` accessors come as a get/set pair sharing one name; record
    // them once so the second accessor of the pair is not emitted twice.
    const classicInputNames = new Set<string>();

    for (const currentMember of members) {
      const memberName = currentMember.name?.getText() ?? '';
      const memberSymbol = currentMember.name ? this.typeChecker.getSymbolAtLocation(currentMember.name) : undefined;
      const isInput = this.isStringPartOfType(currentMember, ANGULAR_INPUT_TYPE);
      const isModel = this.isStringPartOfType(currentMember, ANGULAR_MODEL_TYPE);
      const isOutput = this.isStringPartOfType(currentMember, ANGULAR_OUTPUT_TYPE);
      const { deprecated, since, internal: memberInternal } = getJsDocTags(memberSymbol);
      if (isModel && isPropertyDeclaration(currentMember)) {
        // A `model()` is two-way bindable (an input + a `<name>Change` output); it is
        // reported as a single model entry rather than split across inputs/outputs.
        if (!memberInternal) {
          models.push(Object.assign(this.visitInput(currentMember), { deprecated, since }));
        }
      } else if (isInput && isPropertyDeclaration(currentMember)) {
        if (!memberInternal) {
          inputs.push(Object.assign(this.visitInput(currentMember), { deprecated, since }));
        }
      } else if (this.hasInputDecorator(currentMember) && !isPrivate(currentMember) && !isProtected(currentMember)) {
        // Classic `@Input()` property or get/set accessor pair.
        if (!memberInternal && !classicInputNames.has(memberName)) {
          classicInputNames.add(memberName);
          inputs.push(Object.assign(this.visitClassicInput(currentMember, members), { deprecated, since }));
        }
      } else if (isOutput && isPropertyDeclaration(currentMember)) {
        if (!memberInternal) {
          outputs.push(Object.assign(this.visitOutput(currentMember), { deprecated, since }));
        }
      } else if (
        (isMethodDeclaration(currentMember) || isMethodSignature(currentMember)) &&
        !isAngularLifecycleHook(memberName) &&
        !isPrivateOrProtectedOrInternal(currentMember, this.typeChecker)
      ) {
        methods.push(Object.assign(this.visitMethodDeclaration(currentMember), { deprecated, since }));
      } else if (
        (currentMember.kind === SyntaxKind.PropertyDeclaration ||
          currentMember.kind === SyntaxKind.PropertySignature ||
          currentMember.kind === SyntaxKind.GetAccessor) &&
        !classicInputNames.has(memberName) &&
        !isPrivate(currentMember) &&
        !isProtected(currentMember) &&
        !isInternalMember(currentMember)
      ) {
        properties.push(Object.assign(this.visitProperty(currentMember), { deprecated, since }));
      }
    }

    inputs.sort(byName);
    outputs.sort(byName);
    models.sort(byName);
    properties.sort(byName);

    return { inputs, outputs, models, methods, properties };
  }

  /** Render a symbol's documentation comment to HTML (empty string when absent). */
  describe(symbol: Symbol | undefined): string {
    return displayPartsToHtml(symbol?.getDocumentationComment(this.typeChecker) ?? []);
  }

  visitNamedDeclaration(declaration: Node & { name?: DeclarationName }) {
    const name = declaration.name;
    const symbol = name ? this.typeChecker.getSymbolAtLocation(name) : undefined;
    return {
      name: name?.getText() ?? '',
      type: this.visitType(declaration),
      description: this.describe(symbol),
      examples: getExamples(symbol)
    };
  }

  visitMethodDeclaration(method: MethodDeclaration | MethodSignature) {
    const { type: _, ...base } = this.visitNamedDeclaration(method);
    return {
      ...base,
      args: method.parameters.map((prop) => this.visitNamedDeclaration(prop)),
      returnType: this.returnType(method)
    };
  }

  /**
   * Resolve a method's return type, preferring an explicit annotation (which keeps
   * public type aliases) and otherwise inferring it from the signature. Inference
   * matters for methods written without a return type, e.g. `async open() {}` whose
   * real return type is `Promise<void>`, not `void`.
   */
  returnType(method: MethodDeclaration | MethodSignature): string {
    if (method.type) {
      return this.visitType(method.type);
    }
    const signature = this.typeChecker.getSignatureFromDeclaration(method);
    return signature ? this.typeChecker.typeToString(this.typeChecker.getReturnTypeOfSignature(signature)) : 'void';
  }

  /**
   * Parse the input metadata from a property declaration.
   * @param input property declaration to parse
   * @returns parsed input metadata
   */
  visitInput(input: PropertyDeclaration): InputMetadata {
    const { defaultValue: jsDocDefaultValue } = getJsDocTags(this.typeChecker.getSymbolAtLocation(input.name));
    let defaultValue = jsDocDefaultValue;
    const required =
      !!input.initializer && isCallExpression(input.initializer) && this.isRequiredSignal(input.initializer);
    if (input.initializer && isCallExpression(input.initializer) && !required) {
      // For `input(default, options?)` / `model(default, options?)` the first argument is
      // the default. `input.required(options?)` / `model.required(...)` take no default —
      // their first argument is the options object, so it must not be read as one.
      const args = input.initializer.arguments;
      if (defaultValue === undefined && args.length > 0) {
        defaultValue = this.stringifyDefaultValue(args[0]);
      }
    }
    return {
      ...this.visitNamedDeclaration(input),
      name: this.extractAlias(input) ?? input.name.getText(),
      defaultValue,
      hasBooleanTransform: this.hasBooleanTransform(input),
      required
    };
  }

  /** True when a signal input/model uses `transform: booleanAttribute`. */
  hasBooleanTransform(property: PropertyDeclaration): boolean {
    const initializer = property.initializer;
    if (!initializer || !isCallExpression(initializer)) {
      return false;
    }

    for (const arg of initializer.arguments) {
      if (!isObjectLiteralExpression(arg)) {
        continue;
      }
      for (const prop of arg.properties) {
        if (!isPropertyAssignment(prop) || prop.name.getText() !== 'transform') {
          continue;
        }
        const transform = prop.initializer;
        if (
          (isIdentifier(transform) && transform.text === 'booleanAttribute') ||
          (isPropertyAccessExpression(transform) && transform.name.text === 'booleanAttribute')
        ) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Stringify an initializer node into a documentation default value, or `undefined`
   * when it is not a meaningful literal.
   *
   * Only literals and plain object/array literals are reported. Calls, functions and
   * member accesses (`computed(...)`, `signal([])`, `inject(...)`, `() => ''`,
   * `this._x.asReadonly()`) are implementation detail, not a user-facing default —
   * those should carry an explicit `@defaultValue` tag if a default is worth showing.
   * @param node Node to stringify
   * @returns string representation of the node, or undefined
   */
  stringifyDefaultValue(node: Node): string | undefined {
    // String literals are reported single-quoted (e.g. `input('md')` -> `'md'`); other
    // values stay bare. `node.text` is the unquoted content, so re-add single quotes.
    if (isStringLiteral(node)) {
      return `'${node.text}'`;
    }
    if (node.kind === SyntaxKind.FalseKeyword) {
      return 'false';
    }
    if (node.kind === SyntaxKind.TrueKeyword) {
      return 'true';
    }
    if (
      isNumericLiteral(node) ||
      node.kind === SyntaxKind.NullKeyword ||
      isObjectLiteralExpression(node) ||
      isArrayLiteralExpression(node)
    ) {
      return node.getText();
    }
    return undefined;
  }

  /**
   * Parse the output metadata from a property declaration.
   * @param output property declaration to parse
   * @returns parsed output metadata
   */
  visitOutput(output: PropertyDeclaration): OutputMetadata {
    return {
      ...this.visitNamedDeclaration(output),
      name: this.extractAlias(output) ?? output.name.getText()
    };
  }

  /** True for a `input.required(...)` / `model.required(...)` call (no default value). */
  isRequiredSignal(call: CallExpression): boolean {
    const expression = call.expression;
    return isPropertyAccessExpression(expression) && expression.name.getText() === 'required';
  }

  /**
   * Extract the `alias` from a signal input/output/model declaration.
   *
   * The options object holding the alias can be any argument: `output({ alias })`,
   * `input(default, { alias })` or `input.required({ alias })`. All arguments are
   * scanned for the first object literal that declares a string `alias`.
   * @param property Property declaration to extract the alias from
   * @returns alias name if it exists, otherwise undefined
   */
  extractAlias(property: PropertyDeclaration): string | undefined {
    const initializer = property.initializer;
    if (!initializer || !isCallExpression(initializer)) {
      return undefined;
    }
    for (const arg of initializer.arguments) {
      if (!isObjectLiteralExpression(arg)) {
        continue;
      }
      const aliasProperty = arg.properties.find((prop) => prop.name && prop.name.getText() === 'alias');
      if (aliasProperty && isPropertyAssignment(aliasProperty) && isStringLiteral(aliasProperty.initializer)) {
        return aliasProperty.initializer.text;
      }
    }
    return undefined;
  }

  /** True when a member carries a classic `@Input()` decorator. */
  hasInputDecorator(member: Node): boolean {
    if (!canHaveDecorators(member)) {
      return false;
    }
    return !!getDecorators(member)?.some((decorator) => this.decoratorName(decorator) === 'Input');
  }

  /**
   * Parse a classic `@Input()` member into input metadata.
   *
   * For a get/set accessor pair the public type is the getter's type, so the
   * getter declaration (whichever member of the pair carries it) is used to
   * resolve the type and documentation.
   */
  visitClassicInput(member: ClassElement | TypeElement, members: NodeArray<TypeElement | ClassElement>): InputMetadata {
    const name = member.name?.getText() ?? '';
    const getter = members.find((m) => m.kind === SyntaxKind.GetAccessor && m.name?.getText() === name) ?? member;
    const { defaultValue } = getJsDocTags(member.name ? this.typeChecker.getSymbolAtLocation(member.name) : undefined);
    return {
      ...this.visitNamedDeclaration(getter),
      name,
      defaultValue,
      // Classic `@Input()` has no required-signal concept.
      required: false
    };
  }

  visitProperty(property: ClassElement | TypeElement) {
    const symbol = property.name ? this.typeChecker.getSymbolAtLocation(property.name) : undefined;
    const { defaultValue: jsDocDefaultValue } = getJsDocTags(symbol);
    const initializer = 'initializer' in property ? (property.initializer as Expression | undefined) : undefined;
    return {
      ...this.visitNamedDeclaration(property),
      defaultValue: jsDocDefaultValue ?? (initializer ? this.stringifyDefaultValue(initializer) : undefined)
    };
  }

  /**
   * Return the first explicitly written type argument from Angular signal APIs.
   * This preserves public aliases such as `DfAlertSize` instead of resolving them to their underlying type.
   * @param node Node to inspect
   * @returns the explicit type argument text, if any
   */
  explicitAngularWrappedType(node: Node): string | undefined {
    if (isPropertyDeclaration(node) && node.initializer && isCallExpression(node.initializer)) {
      const callExpression = node.initializer;
      const expression = callExpression.expression;
      const apiName = isIdentifier(expression)
        ? expression.getText()
        : isPropertyAccessExpression(expression)
          ? expression.expression.getText()
          : undefined;
      if (apiName && ['input', 'model', 'output'].includes(apiName) && callExpression.typeArguments?.length) {
        return callExpression.typeArguments[0].getText();
      }
    }
    return undefined;
  }

  /**
   * Parse the type of a node, taking into account Angular wrapped types.
   * @param node Node to extract the type from
   * @returns string value of the type
   */
  visitType(node?: Node): string {
    if (!node) {
      return 'void';
    }
    const explicitAngularWrappedType = this.explicitAngularWrappedType(node);
    if (explicitAngularWrappedType) {
      return explicitAngularWrappedType;
    }
    const type = this.typeChecker.getTypeAtLocation(node);
    const typeString = this.typeChecker.typeToString(type);
    if (ANGULAR_WRAPPED_TYPES.some((term) => typeString.includes(term))) {
      const typeRef = type as TypeReference;
      const typeArgs = typeRef.typeArguments;
      if (typeArgs && typeArgs.length > 0) {
        return this.typeChecker.typeToString(typeArgs[0]);
      }
    }
    return typeString;
  }

  isDirectiveDecorator(decorator: Decorator): boolean {
    const name = this.decoratorName(decorator);
    return name === 'Directive' || name === 'Component';
  }

  isServiceDecorator(decorator: Decorator): boolean {
    const name = this.decoratorName(decorator);
    return name === 'Injectable' || name === 'Service';
  }

  /**
   * Checks if a node's type includes a specific string part.
   * @param node node to check
   * @param part string part to check for in the type
   * @returns true if the node's type includes the specified part, false otherwise
   */
  isStringPartOfType(node: Node, part: string) {
    return this.typeChecker.typeToString(this.typeChecker.getTypeAtLocation(node)).includes(part);
  }
}

export function parseOutApiDocs(programFiles: string[]): Record<string, ApiEntry> {
  const apiDocVisitor = new APIDocVisitor(programFiles);
  const raw = programFiles.reduce<Record<string, ApiEntry>>((soFar, file) => {
    const directivesInFile = apiDocVisitor.visitSourceFile(file);

    directivesInFile.forEach((directive) => {
      soFar[directive.className] = directive;
    });

    return soFar;
  }, {});
  return foldInheritedMembers(raw);
}
