import { describe, it, expect } from 'vitest';
import { generateSlug } from '../../src/utils/generateSlug.ts';

describe('generateSlug', () => {
  it('converts title to lowercase slug', () => {
    expect(generateSlug('Hello World')).toBe('hello-world');
  });

  it('trims whitespace', () => {
    expect(generateSlug('  Hello World  ')).toBe('hello-world');
  });

  it('replaces multiple space with a single dash', () => {
    expect(generateSlug('Hello  World')).toBe('hello-world');
  });

  it('normalizes consecutive dashes', () => {
    expect(generateSlug('Hello--World')).toBe('hello-world');
  });

  it('removes special characters', () => {
    expect(generateSlug('Hello world!!!')).toBe('hello-world');
  });

  it('removes unsupported characters', () => {
    expect(generateSlug('Node.js & Express')).toBe('nodejs-express');
  });

  it('preserves numbers', () => {
    expect(generateSlug('123 Testing')).toBe('123-testing');
  });

});
