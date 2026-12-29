import { describe, expect, it } from 'vitest';
import { damageOf, damageText, livesLeft, livesText } from '../src/core/damage';

describe('damage tables', () => {
  it('crítico: head and chest center take a life, torso half', () => {
    expect([damageOf('a', 'head'), damageOf('a', 'crit'), damageOf('a', 'torso'), damageOf('a', 'arm'), damageOf('a', 'leg')]).toEqual([4, 4, 2, 1, 1]);
  });
  it('escalonado: head 1, torso ¾, limbs ¼', () => {
    expect([damageOf('b', 'head'), damageOf('b', 'crit'), damageOf('b', 'torso'), damageOf('b', 'arm')]).toEqual([4, 3, 3, 1]);
  });
});

describe('lives', () => {
  it.each([[20, '5'], [15, '3¾'], [2, '½'], [0, '0'], [9, '2¼']])('%i quarters reads %s', (q, text) => expect(livesText(q)).toBe(text));
  it.each([[4, '1 vida'], [3, '¾ de vida'], [1, '¼ de vida']])('%i quarters of damage reads %s', (q, text) => expect(damageText(q)).toBe(text));
  it('never goes below zero and ignores junk from the network', () => {
    expect(livesLeft(20, 25)).toBe(0);
    expect(livesLeft(20, 'x')).toBe(20);
    expect(livesLeft(20, -3)).toBe(20);
    expect(livesLeft(20, 6.9)).toBe(14);
  });
});
