import { getPinoConfig } from './pino-config';

describe('getPinoConfig', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('stamps each log line with the time of the log event', () => {
    const timestamp = getPinoConfig().timestamp as () => string;

    expect(timestamp()).toBe(',"sseLogTime":"2026-01-01T00:00:00.000Z"');

    jest.advanceTimersByTime(5000);

    expect(timestamp()).toBe(',"sseLogTime":"2026-01-01T00:00:05.000Z"');
  });
});
