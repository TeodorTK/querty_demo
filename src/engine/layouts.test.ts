import { describe, expect, it } from 'vitest';
import { charFromKey, fingerFor, fixCedilla, getLayout, layoutFor, shiftCodeFor, stripDiacritics } from './layouts';

describe('layouts', () => {
  it('Romanian Standard: diacriticele sunt pe [ ] \\ ; \'', () => {
    const l = getLayout('ro-standard');
    expect(l.locate('ă')).toEqual({ code: 'BracketLeft', shift: false, altgr: false });
    expect(l.locate('Ă')).toEqual({ code: 'BracketLeft', shift: true, altgr: false });
    expect(l.locate('î')?.code).toBe('BracketRight');
    expect(l.locate('â')?.code).toBe('Backslash');
    expect(l.locate('ș')?.code).toBe('Semicolon');
    expect(l.locate('ț')?.code).toBe('Quote');
  });

  it('Romanian Programmers: AltGr + literă', () => {
    const l = getLayout('ro-programmers');
    expect(l.locate('ă')).toEqual({ code: 'KeyA', shift: false, altgr: true });
    expect(l.locate('Ț')).toEqual({ code: 'KeyT', shift: true, altgr: true });
    expect(l.locate('a')).toEqual({ code: 'KeyA', shift: false, altgr: false });
  });

  it('US: majusculele cer Shift, spațiul e pe Space', () => {
    const l = getLayout('us');
    expect(l.locate('A')).toEqual({ code: 'KeyA', shift: true, altgr: false });
    expect(l.locate(' ')?.code).toBe('Space');
    expect(l.locate('?')).toEqual({ code: 'Slash', shift: true, altgr: false });
    expect(l.locate('ă')).toBeNull();
  });

  it('us-map marchează tastele remapate', () => {
    const l = getLayout('us-map');
    const k = l.rows.flat().find((x) => x.code === 'Semicolon')!;
    expect(k.mapped).toBe(true);
    expect(k.base).toBe('ș');
  });

  it('degete și Shift pe mâna opusă', () => {
    expect(fingerFor('KeyA')).toBe('lp');
    expect(fingerFor('KeyF')).toBe('li');
    expect(fingerFor('KeyJ')).toBe('ri');
    expect(fingerFor('Space')).toBe('th');
    expect(shiftCodeFor('KeyA')).toBe('ShiftRight');
    expect(shiftCodeFor('KeyJ')).toBe('ShiftLeft');
  });

  it('layoutFor: engleza e mereu US; us-plain -> us', () => {
    expect(layoutFor('en_1k', 'ro-standard')).toBe('us');
    expect(layoutFor('ro_1k', 'ro-standard')).toBe('ro-standard');
    expect(layoutFor('ro_1k', 'us-plain')).toBe('us');
  });

  it('normalizează cedila în virgulă și elimină diacriticele', () => {
    expect(fixCedilla('şţŞŢ')).toBe('șțȘȚ');
    expect(stripDiacritics('Țară înțeleaptă, șarpe și mâță')).toBe('Tara inteleapta, sarpe si mata');
  });

  it('charFromKey: us-map transformă tastele ASCII în diacritice', () => {
    expect(charFromKey('[', 'BracketLeft', false, 'us-map')).toBe('ă');
    expect(charFromKey('{', 'BracketLeft', true, 'us-map')).toBe('Ă');
    expect(charFromKey(';', 'Semicolon', false, 'us-map')).toBe('ș');
    expect(charFromKey(':', 'Semicolon', true, 'us-map')).toBe('Ș');
    expect(charFromKey("'", 'Quote', false, 'us-map')).toBe('ț');
    expect(charFromKey('a', 'KeyA', false, 'us-map')).toBe('a');
  });

  it('charFromKey: layout românesc real — nu dublează maparea; cedila e normalizată', () => {
    expect(charFromKey('ă', 'BracketLeft', false, 'us-map')).toBe('ă');
    expect(charFromKey('ş', 'Semicolon', false, 'ro-standard')).toBe('ș');
    expect(charFromKey('ţ', 'Quote', true, 'ro-standard')).toBe('ț');
    expect(charFromKey('[', 'BracketLeft', false, 'ro-standard')).toBe('[');
    expect(charFromKey('Shift', 'ShiftLeft', false, 'us')).toBeNull();
    expect(charFromKey('Dead', 'Quote', false, 'us')).toBeNull();
  });
});
