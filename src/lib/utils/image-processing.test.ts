import { describe, expect, it } from 'vitest';
import { fitWithin } from './image-processing';

describe('fitWithin', () => {
	it('keeps images that already fit', () => {
		expect(fitWithin(800, 600, 1000, 1000)).toEqual({ width: 800, height: 600 });
	});

	it('scales by the tighter bound and keeps the aspect ratio', () => {
		expect(fitWithin(3000, 2000, 1000, 1000)).toEqual({ width: 1000, height: 667 });
		expect(fitWithin(2000, 3000, 1000, 500)).toEqual({ width: 333, height: 500 });
	});

	it('defaults to the processing max of 1000 × 1000', () => {
		expect(fitWithin(4000, 1000)).toEqual({ width: 1000, height: 250 });
	});

	it('never upscales with infinite bounds', () => {
		expect(fitWithin(4000, 3000, Infinity, Infinity)).toEqual({ width: 4000, height: 3000 });
	});
});
