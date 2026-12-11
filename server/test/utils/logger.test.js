import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createLogger } from '../../src/utils/logger.js';

function capture(level) {
  const lines = [];
  const logger = createLogger('orders', {
    level,
    write: (lvl, line) => lines.push({ lvl, line }),
    now: () => new Date('2026-12-11T05:00:00.000Z'),
  });
  return { logger, lines };
}

describe('logger', () => {
  it('writes timestamp, level, scope and message', () => {
    const { logger, lines } = capture('info');
    logger.info('order placed');
    assert.equal(lines[0].line, '2026-12-11T05:00:00.000Z INFO [orders] order placed');
  });

  it('hides messages below the configured level', () => {
    const { logger, lines } = capture('warn');
    logger.debug('d');
    logger.info('i');
    logger.warn('w');
    logger.error('e');
    assert.deepEqual(lines.map((l) => l.lvl), ['warn', 'error']);
  });

  it('writes everything at debug level', () => {
    const { logger, lines } = capture('debug');
    ['debug', 'info', 'warn', 'error'].forEach((name) => logger[name]('x'));
    assert.equal(lines.length, 4);
  });

  it('writes nothing when silent', () => {
    const { logger, lines } = capture('silent');
    logger.error('boom');
    assert.equal(lines.length, 0);
  });

  it('falls back to info for an unknown level name', () => {
    const { logger, lines } = capture('verbose');
    logger.debug('hidden');
    logger.info('shown');
    assert.equal(lines.length, 1);
  });

  it('appends error details, using the stack for Error objects', () => {
    const { logger, lines } = capture('info');
    logger.error('failed', new Error('disk full'));
    assert.match(lines[0].line, /failed \| Error: disk full/);
  });

  it('appends plain details as text', () => {
    const { logger, lines } = capture('info');
    logger.warn('retrying', 'attempt 2');
    assert.match(lines[0].line, /retrying \| attempt 2$/);
  });
});
