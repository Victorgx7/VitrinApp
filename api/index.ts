import type { Request, Response } from 'express';
import { criarAppApi } from '../server.js';

const app = criarAppApi();

export default function handler(req: Request, res: Response) {
  const url = new URL(req.url || '/', 'http://localhost');
  const rota = url.searchParams.get('__vitrin_api_route');

  if (rota !== null) {
    url.searchParams.delete('__vitrin_api_route');
    req.url = `/api/${rota.replace(/^\/+/, '')}${url.search}`;
  }

  return app(req, res);
}
