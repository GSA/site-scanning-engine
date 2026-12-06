import { LoggerModule } from 'nestjs-pino';
import { DestinationStream } from 'pino';
import { getPinoHttpConfig } from './config/pino-http-config';
import { RootLoggerMeta } from './types';

/**
 * Injects the LoggerModule.
 *
 * @param rootMeta - Metadata to be applied to all log events.
 * @param destination - Where to write log lines; defaults to stdout. Used by tests.
 * @returns void
 */
export function injectLoggerModule(
  rootMeta: RootLoggerMeta = {},
  destination?: DestinationStream,
) {
  return LoggerModule.forRoot({
    pinoHttp: {
      ...getPinoHttpConfig(rootMeta, destination),
    },
    renameContext: 'sseContext',
  });
}
