import {it,expect} from 'vitest';
import {forecastStart} from './weather';
it('selects upcoming hours using the provider location clock, independent of the PC timezone',()=>{
  const hours=['2026-12-06T22:00','2026-12-06T23:00','2026-12-07T00:00'];
  expect(forecastStart(hours,'2026-12-06T22:15')).toBe(1);
  expect(forecastStart(hours,'2026-12-07T00:00')).toBe(2);
});
