import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';
import { CASE_MATERIALS, KEYCAP_COLORWAYS, KEYCAP_MATERIALS, KEYCAP_PROFILES, SWITCHES } from '../data/catalog';
import { LAYOUT_OPTIONS } from '../data/layouts';

describe('the text search engines read', () => {
  it('counts what the catalog holds', () => {
    expect(html).toContain(`Try ${SWITCHES.length} switches`);
    expect(html).toContain(`${SWITCHES.length} of them`);
    expect(html).toContain(`${KEYCAP_PROFILES.length} shapes, ${KEYCAP_MATERIALS.length} materials and ${KEYCAP_COLORWAYS.length} colorways.`);
    expect(html).toContain(`${LAYOUT_OPTIONS.length} layouts in ${CASE_MATERIALS.length} materials`);
  });
});
