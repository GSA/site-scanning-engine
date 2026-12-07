import { Controller, Get, INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Logger as PinoLogger } from 'nestjs-pino';
import { Writable } from 'stream';
import { injectLoggerModule } from './module-injector';

// The global mock in test/jest.setup.ts hides the real pino, pino-http and
// nestjs-pino. This suite loads all three to catch incompatibilities after
// a dependency bump.
jest.unmock('pino');

@Controller()
class PingController {
  @Get('ping')
  ping() {
    return 'pong';
  }
}

describe('injectLoggerModule with the real logging libraries', () => {
  const originalForceJson = process.env.FORCE_JSON_LOG_OUTPUT;
  const lines: Record<string, any>[] = [];
  let app: INestApplication;

  // One app for the whole file: nestjs-pino 5 caches its pino-http instance
  // per process and does not export a reset, so a second app would keep
  // logging through the first one's logger.
  beforeAll(async () => {
    process.env.FORCE_JSON_LOG_OUTPUT = 'true';
    const sink = new Writable({
      write(chunk, _encoding, callback) {
        lines.push(JSON.parse(chunk.toString()));
        callback();
      },
    });

    const moduleRef = await Test.createTestingModule({
      imports: [injectLoggerModule({ applicationName: 'test-app' }, sink)],
      controllers: [PingController],
    }).compile();
    app = moduleRef.createNestApplication({ bufferLogs: true });
    app.useLogger(app.get(PinoLogger));
    await app.listen(0);
  });

  afterAll(async () => {
    await app.close();
    if (originalForceJson === undefined) {
      delete process.env.FORCE_JSON_LOG_OUTPUT;
    } else {
      process.env.FORCE_JSON_LOG_OUTPUT = originalForceJson;
    }
  });

  it('logs each HTTP request with request, response and root metadata', async () => {
    // Read the body so the response has finished before the lines are checked.
    await (await fetch(`${await app.getUrl()}/ping`)).text();

    const requestLines = lines.filter((line) => line.req?.url === '/ping');
    expect(requestLines).toHaveLength(1);
    const [requestLine] = requestLines;
    expect(requestLine).toMatchObject({
      applicationName: 'test-app',
      executionId: expect.stringMatching(/.+/),
      project: 'site-scanning',
      level: 30,
      levelName: 'info',
      req: { method: 'GET', url: '/ping' },
      res: { statusCode: 200 },
    });
    expect(typeof requestLine?.responseTime).toBe('number');
  });

  it.each([
    ['log', 30, 'info'],
    ['warn', 40, 'warn'],
    ['error', 50, 'error'],
  ] as const)(
    'writes Nest Logger.%s calls at level %i',
    (method, level, levelName) => {
      const message = `smoke ${method}`;

      new Logger('SmokeContext')[method](message);

      const matchingLines = lines.filter((line) => line.msg === message);
      expect(matchingLines).toHaveLength(1);
      expect(matchingLines[0]).toMatchObject({
        level,
        levelName,
        sseContext: 'SmokeContext',
      });
    },
  );
});
