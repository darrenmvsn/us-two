import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { BROWSER_EVENTS } from './browser-events';
import { ANALYTICS_EVENTS, eventPropertySchemas } from './event-catalog';
import { ANALYTICS_APP } from './public-config';

/**
 * `analytics/taxonomy.json` is the contract the docs, dashboards and the
 * tracking check read (analytics standard rule 1). This fails the moment the
 * code's catalogs and it disagree: an event added, renamed or dropped, or a
 * property changed, on either side.
 */
interface TaxonomyEvent {
  name: string;
  source: 'server' | 'browser' | 'posthog';
  journey: string;
  description: string;
  properties: Record<string, string>;
  max_silence_days: number | null;
}

interface Taxonomy {
  app: string;
  production_hosts: string[];
  core_event: string;
  events: TaxonomyEvent[];
  funnels: { name: string; steps: string[]; aggregation_group?: string }[];
  retention: { start: string; return: string };
}

const taxonomy = JSON.parse(readFileSync(path.join(process.cwd(), 'analytics/taxonomy.json'), 'utf8')) as Taxonomy;
const bySource = (source: TaxonomyEvent['source']) => taxonomy.events.filter((e) => e.source === source);
const sorted = (names: Iterable<string>) => [...names].sort();

/**
 * A zod property schema in the taxonomy's notation: `string`, `number`,
 * `boolean`, `a|b|c` for an enum, `|null` added when it may be null. A seat
 * (`0 | 1`) is a `number`. Throws on a schema the notation cannot say, so a
 * new kind of property fails here instead of passing unchecked.
 */
function taxonomyType(schema: z.ZodType): string {
  if (schema instanceof z.ZodOptional) return taxonomyType(schema.unwrap() as z.ZodType);
  if (schema instanceof z.ZodNullable) return `${taxonomyType(schema.unwrap() as z.ZodType)}|null`;
  if (schema instanceof z.ZodString) return 'string';
  if (schema instanceof z.ZodNumber) return 'number';
  if (schema instanceof z.ZodBoolean) return 'boolean';
  if (schema instanceof z.ZodEnum) return schema.options.join('|');
  if (schema instanceof z.ZodUnion && schema.options.every((o) => o instanceof z.ZodLiteral && typeof o.value === 'number')) return 'number';
  throw new Error(`no taxonomy notation for a ${schema.def.type} schema`);
}

describe('analytics taxonomy', () => {
  it('names this app and its production host', () => {
    expect(taxonomy.app).toBe(ANALYTICS_APP);
    expect(taxonomy.production_hosts).toEqual(['us-two-silk.vercel.app']);
  });

  it('lists exactly the server catalog, with the same properties and types', () => {
    expect(sorted(bySource('server').map((e) => e.name))).toEqual(sorted(ANALYTICS_EVENTS));
    for (const event of bySource('server')) {
      const schemas = eventPropertySchemas(event.name as (typeof ANALYTICS_EVENTS)[number]);
      const types = Object.fromEntries(Object.entries(schemas).map(([name, schema]) => [name, taxonomyType(schema)]));
      expect(event.properties, event.name).toEqual(types);
    }
  });

  it('writes a nullable property with |null, as round_revealed.matched is for an open question', () => {
    expect(taxonomyType(z.boolean().nullable())).toBe('boolean|null');
    expect(taxonomyType(z.enum(['a', 'b']).optional())).toBe('a|b');
    expect(() => taxonomyType(z.array(z.string()))).toThrow();
  });

  it('lists exactly the browser catalog, with the same properties and types', () => {
    expect(sorted(bySource('browser').map((e) => e.name))).toEqual(sorted(Object.keys(BROWSER_EVENTS)));
    for (const event of bySource('browser')) {
      expect(event.properties, event.name).toEqual(BROWSER_EVENTS[event.name as keyof typeof BROWSER_EVENTS]);
    }
  });

  it('keeps every name unique, snake_case past tense or a PostHog $event, with valid fields', () => {
    const names = taxonomy.events.map((e) => e.name);
    expect(new Set(names).size).toBe(names.length);
    for (const event of taxonomy.events) {
      expect(event.name, event.name).toMatch(event.source === 'posthog' ? /^\$[a-z_]+$/ : /^[a-z]+(_[a-z]+)*$/);
      expect(['acquisition', 'activation', 'core', 'engagement', 'monetisation', 'error'], event.name).toContain(event.journey);
      expect(event.description.length, event.name).toBeGreaterThan(10);
      expect(event.max_silence_days === null || (Number.isInteger(event.max_silence_days) && event.max_silence_days > 0), event.name).toBe(true);
      for (const type of Object.values(event.properties)) expect(type, event.name).toMatch(/^[a-z_]+(\|[a-z_]+)*$/);
    }
  });

  it('builds funnels, retention and the core event only from listed events', () => {
    const names = new Set(taxonomy.events.map((e) => e.name));
    const used = [taxonomy.core_event, taxonomy.retention.start, taxonomy.retention.return, ...taxonomy.funnels.flatMap((f) => f.steps)];
    for (const name of used) expect(names, name).toContain(name);
  });
});
