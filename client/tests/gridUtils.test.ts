import { describe, expect, it } from 'vitest';
import { getColLabel, getCoordinateLabel, getRowLabel } from '../src/domain/gridUtils';

describe('client gridUtils', () => {
  it('formats column, row, and combined tactical coordinates', () => {
    expect(getColLabel(0)).toBe('A');
    expect(getColLabel(11)).toBe('L');
    expect(getRowLabel(0)).toBe('1');
    expect(getRowLabel(11)).toBe('12');
    expect(getCoordinateLabel(3, 1)).toBe('B4');
    expect(getCoordinateLabel(11, 11)).toBe('L12');
  });
});
