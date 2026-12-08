import { pinoHttp } from 'pino-http';
import { getPinoHttpConfig } from './pino-http-config';

// Runs against the global pino mock in test/jest.setup.ts, which every spec
// that boots an app module (including the API e2e test) also gets.
describe('pino-http under the global pino mock', () => {
  it('builds pino-http middleware', () => {
    expect(() => pinoHttp(getPinoHttpConfig())).not.toThrow();
  });

  it('supports pino-http creating its default logger', () => {
    expect(() => pinoHttp()).not.toThrow();
  });
});
