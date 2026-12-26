import { beforeEach, describe, expect, it, vi } from 'vitest';
import { request } from '@/platform/request';
import { queryCity } from './service';

// The service calls our own `request` since plan 2's Step 3 (Umi's before).
vi.mock('@/platform/request', () => ({
  request: vi.fn(),
}));

describe('account settings service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(request).mockResolvedValue({ data: [] });
  });

  it('encodes province when requesting city options', async () => {
    await queryCity('33/000?x=1');

    expect(request).toHaveBeenCalledWith(
      '/api/geographic/city/33%2F000%3Fx%3D1',
    );
  });
});
