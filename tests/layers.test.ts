import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import ts from 'typescript';
import { DOMAIN_LAYER } from '../src/domain';
import { AI_LAYER } from '../src/ai';
import { FEATURES_LAYER } from '../src/features';

type LayerName = 'domain' | 'shared' | 'ai' | 'features';

interface TargetLayer {
  readonly layer: string;
  readonly rest: string;
}

const ROOT = process.cwd();
const SRC_DIR = path.resolve(ROOT, 'src');
const UI_PACKAGES = ['react', 'react-dom', 'zustand'];
const FORBIDDEN_LAYERS: Record<Exclude<LayerName, 'features'>, string[]> = {
  domain: ['ai', 'features', 'app'],
  shared: ['domain', 'ai', 'features', 'app'],
  ai: ['features', 'app'],
};
const LAYER_SEGMENT_RE = /(?:^|\/)(domain|shared|ai|features|app)(?:\/(.*))?$/;

/** Recursively gathers TypeScript and TSX file paths under a directory. */
function collectLayerFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return collectLayerFiles(full);
    return entry.isFile() && /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

/** Reads the string specifier from an import, re-export, or dynamic import AST node. */
function getModuleSpecifier(node: ts.Node): string | null {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
    const spec = node.moduleSpecifier;
    return spec && ts.isStringLiteral(spec) ? spec.text : null;
  }
  if (
    ts.isCallExpression(node) &&
    node.expression.kind === ts.SyntaxKind.ImportKeyword
  ) {
    const arg = node.arguments[0];
    return arg && ts.isStringLiteral(arg) ? arg.text : null;
  }
  return null;
}

/** Extracts static value/type imports, multiline imports, re-exports, and dynamic imports. */
function extractSpecifiers(file: string, text: string): readonly string[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const specs: string[] = [];
  const visit = (node: ts.Node): void => {
    const spec = getModuleSpecifier(node);
    if (spec !== null) specs.push(spec);
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(sf, visit);
  return specs;
}

/** Checks whether a specifier references a forbidden UI or store package. */
function isForbiddenPackage(spec: string): boolean {
  return UI_PACKAGES.some((pkg) => spec === pkg || spec.startsWith(`${pkg}/`));
}

/** Resolves a relative or alias module specifier to its layer name and subpath. */
function parseTargetLayer(relFile: string, spec: string): TargetLayer | null {
  if (spec.startsWith('.')) {
    const resolved = path.posix.normalize(
      path.posix.join(path.posix.dirname(relFile), spec)
    );
    if (!resolved.startsWith('src/')) return null;
    const parts = resolved.slice(4).split('/');
    const layer = parts[0];
    return layer ? { layer, rest: parts.slice(1).join('/') } : null;
  }
  const match = LAYER_SEGMENT_RE.exec(spec);
  return match?.[1] ? { layer: match[1], rest: match[2] ?? '' } : null;
}

/** Validates an import specifier for domain, shared, or ai architectural rules. */
function checkNonFeatureSpec(
  layer: Exclude<LayerName, 'features'>,
  spec: string,
  target: TargetLayer | null
): string | null {
  if (layer !== 'shared' && isForbiddenPackage(spec)) return `pkg:${spec}`;
  if (!target) return null;
  if (FORBIDDEN_LAYERS[layer].includes(target.layer)) {
    return `${target.layer}:${spec}`;
  }
  if (
    layer === 'domain' &&
    target.layer === 'shared' &&
    !/^result($|[./])/.test(target.rest)
  ) {
    return `shared:${spec}`;
  }
  return null;
}

/** Validates an import specifier inside src/features against cross-feature slice rules. */
function checkFeatureSpec(
  spec: string,
  target: TargetLayer | null,
  relFile: string
): string | null {
  if (!target || target.layer !== 'features') return null;
  const currentSlice = relFile.split('/')[2] ?? '';
  const targetSlice = target.rest.split('/')[0] ?? '';
  return targetSlice && targetSlice !== currentSlice
    ? `cross-feature ${targetSlice} (${spec})`
    : null;
}

/** Collects all layer boundary violations for a single source snippet. */
function findViolations(layer: LayerName, rel: string, text: string): string[] {
  const violations: string[] = [];
  for (const spec of extractSpecifiers(rel, text)) {
    const target = parseTargetLayer(rel, spec);
    const reason =
      layer === 'features'
        ? checkFeatureSpec(spec, target, rel)
        : checkNonFeatureSpec(layer, spec, target);
    if (reason !== null) violations.push(`${rel}: ${reason}`);
  }
  return violations;
}

/** Scans every TypeScript and TSX file in a layer directory for forbidden imports. */
function scanLayer(layer: LayerName): string[] {
  return collectLayerFiles(path.join(SRC_DIR, layer)).flatMap((file) => {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    return findViolations(layer, rel, fs.readFileSync(file, 'utf-8'));
  });
}

describe('Architectural layer boundaries', () => {
  it('exports layer marker tokens', () => {
    expect(DOMAIN_LAYER).toBe('domain');
    expect(AI_LAYER).toBe('ai');
    expect(FEATURES_LAYER).toBe('features');
  });

  it('enforces domain, shared, ai, and features import boundaries', () => {
    expect(scanLayer('domain')).toEqual([]);
    expect(scanLayer('shared')).toEqual([]);
    expect(scanLayer('ai')).toEqual([]);
    expect(scanLayer('features')).toEqual([]);
  });

  it('detects value, type, multiline, and re-export violations across layers', () => {
    const cases: readonly [LayerName, string, string, number][] = [
      [
        'domain',
        'src/domain/sample.ts',
        "import type { X } from '../ai/x';\nexport {\n  y,\n} from '../shared/ports';\nimport 'react-dom/client';",
        3,
      ],
      [
        'shared',
        'src/shared/sample.ts',
        "import { z } from '../domain/aqi';\nexport * from '../app/store';",
        2,
      ],
      [
        'ai',
        'src/ai/sample.ts',
        "import zustand from 'zustand/react/shallow';\nimport type { P } from '../features/plan';",
        2,
      ],
      [
        'features',
        'src/features/plan/panel.tsx',
        "import { a } from './local';\nimport { b } from './sub/leaf';\nimport { c } from '../print';\nexport { d } from '../../features/air-now';",
        2,
      ],
    ];
    for (const [layer, file, code, count] of cases) {
      expect(findViolations(layer, file, code)).toHaveLength(count);
    }
  });
});
