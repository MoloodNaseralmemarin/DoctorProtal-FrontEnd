import { HttpErrorResponse } from '@angular/common/http';

import { toApiError } from './api-error';

describe('toApiError', () => {
  it('reports a Persian message when the login rate limit returns 429', () => {
    const error = new HttpErrorResponse({ status: 429, statusText: 'Too Many Requests' });

    const result = toApiError(error);

    expect(result.status).toBe(429);
    expect(result.message).toContain('تعداد درخواست‌ها');
  });

  it('prefers the server validation message when one is provided', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { message: 'Username is already taken.' },
    });

    expect(toApiError(error).message).toBe('Username is already taken.');
  });

  it('flags an HTML fallback served with HTTP 200 as a wrong API route', () => {
    const error = new HttpErrorResponse({ status: 200, error: '<!doctype html><html></html>' });

    expect(toApiError(error).message).toContain('HTML');
  });
});
