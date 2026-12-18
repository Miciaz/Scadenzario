import { AppError, isAppError, toAppError } from './AppError';
import { reportError, subscribeToErrors } from './reportError';

describe('toAppError', () => {
  it('lascia invariato un AppError', () => {
    const e = new AppError('NOT_FOUND');
    expect(toAppError(e)).toBe(e);
  });

  it('avvolge un Error conservando la causa', () => {
    const cause = new Error('boom');
    const e = toAppError(cause, 'DB_OPEN_FAILED');
    expect(isAppError(e)).toBe(true);
    expect(e.code).toBe('DB_OPEN_FAILED');
    expect(e.cause).toBe(cause);
  });

  it('gestisce valori non Error', () => {
    expect(toAppError('stringa').code).toBe('UNKNOWN');
  });
});

describe('reportError', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it('notifica gli ascoltatori e permette la disiscrizione', () => {
    const listener = jest.fn();
    const unsubscribe = subscribeToErrors(listener);
    reportError(new Error('x'), 'test');
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ code: 'UNKNOWN' }));
    unsubscribe();
    reportError(new Error('y'));
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
