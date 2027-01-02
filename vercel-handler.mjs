import { app } from './server.mjs';

export function createApiHandler(basePath) {
  const normalizedBase = basePath.replace(/\/+$/, '');
  const finalSegment = normalizedBase.slice(normalizedBase.lastIndexOf('/') + 1);

  return function handleApiRequest(req, res) {
    const originalUrl = req.url || '/';
    const queryIndex = originalUrl.indexOf('?');
    const pathname = queryIndex === -1 ? originalUrl : originalUrl.slice(0, queryIndex);
    const search = queryIndex === -1 ? '' : originalUrl.slice(queryIndex);

    if (!pathname.startsWith('/api/')) {
      const hasBaseSegment = pathname === `/${finalSegment}` || pathname.startsWith(`/${finalSegment}/`);
      const suffix = hasBaseSegment ? pathname.slice(finalSegment.length + 1) : pathname;
      req.url = `${normalizedBase}${suffix.startsWith('/') ? suffix : `/${suffix}`}${search}`;
    }

    return app(req, res);
  };
}
