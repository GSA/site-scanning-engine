import { pinoHttp } from 'pino-http';
import { getPinoHttpConfig } from './pino-http-config';

// Runs against the global pino mock in test/jest.setup.ts, which every spec
// that boots an app module (including the API e2e test) also gets.
describe('getPinoHttpConfig with the mocked root logger', () => {
  it('builds pino-http middleware', () => {
    expect(() => pinoHttp(getPinoHttpConfig())).not.toThrow();
  });

  it('supports pino-http creating its default logger', () => {
    expect(() => pinoHttp()).not.toThrow();
  });
});
