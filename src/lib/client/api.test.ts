import { describe, expect, it } from 'vitest';
import { endpointOf } from './api';

describe('endpointOf', () => {
  it('replaces ids so refused requests group by route', () => {
    expect(endpointOf('/api/us/this-or-that/cmabc123def456ghi/picks')).toBe('/api/us/this-or-that/:id/picks');
    expect(endpointOf('/api/us/rounds')).toBe('/api/us/rounds');
    expect(endpointOf('/api/us?x=1')).toBe('/api/us');
  });
});
