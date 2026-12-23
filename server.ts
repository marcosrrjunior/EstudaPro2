import 'dotenv/config';
import express, { type Request as ExpressReq, type Response as ExpressRes } from 'express';
import { Readable } from 'node:stream';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { getLocalDatabase } from './server/sqlite-db';
import { setActiveLocalDB } from './server/local-env';

import * as stateRoute from './app/api/state/route';
import * as actionsRoute from './app/api/actions/route';
import * as exportRoute from './app/api/export/route';
import * as notebooksRoute from './app/api/notebooks/route';
import * as pdfFoldersRoute from './app/api/pdf-folders/route';
import * as pdfTutorRoute from './app/api/pdf-tutor/route';
import * as pdfsRoute from './app/api/pdfs/route';
import * as pdfByIdRoute from './app/api/pdfs/[id]/route';
import * as pdfContentRoute from './app/api/pdfs/[id]/content/route';
import * as pdfAnnotationsRoute from './app/api/pdfs/[id]/annotations/route';
import * as pdfAnnotationByIdRoute from './app/api/pdfs/[id]/annotations/[annotationId]/route';
import * as pdfReaderRoute from './app/api/pdfs/[id]/reader/route';
import * as studySyncRoute from './app/api/study-sync/route';

type RouteContext = { params: Promise<Record<string, string>> };
type RouteHandler = (request: Request, context: RouteContext) => Promise<Response>;

function toWebRequest(req: ExpressReq): Request {
  const protocol = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'http';
  const host = req.headers.host || 'localhost:3000';
  const url = `${protocol}://${host}${req.originalUrl}`;

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const v of value) headers.append(key, v);
    } else {
      headers.set(key, value);
    }
  }

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const body = hasBody ? (Readable.toWeb(req) as unknown as BodyInit) : undefined;

  return new Request(url, {
    method: req.method,
    headers,
    body,
    // Required by Node/undici when streaming a Request body
    ...(hasBody ? { duplex: 'half' } : {}),
  } as RequestInit);
}

async function sendWebResponse(webRes: Response, res: ExpressRes) {
  res.status(webRes.status);
  webRes.headers.forEach((value, key) => {
    // Express/Node handles transfer-encoding automatically when streaming
    if (key.toLowerCase() === 'transfer-encoding') return;
    res.setHeader(key, value);
  });
  if (!webRes.body) {
    res.end();
    return;
  }
  const nodeStream = Readable.fromWeb(webRes.body as unknown as import('node:stream/web').ReadableStream);
  nodeStream.pipe(res);
}

function mount(
  app: express.Express,
  routePath: string,
  handlers: Partial<Record<'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE' | 'HEAD', RouteHandler>>,
) {
  app.all(routePath, async (req, res) => {
    const method = req.method.toUpperCase() as keyof typeof handlers;
    const handler = handlers[method];
    if (!handler) {
      res.status(405).json({ error: 'Método não permitido.' });
      return;
    }
    try {
      const expectedOwner = req.headers['x-estudapro-owner'];
      if (typeof expectedOwner === 'string' && expectedOwner !== encodeURIComponent('local-offline-device')) {
        res.status(401).json({ error: 'Conta alterada. Reabra e sincronize com a conta correta.' });
        return;
      }
      const webReq = toWebRequest(req);
      const params: Record<string, string> = {};
      for (const [k, v] of Object.entries(req.params)) {
        params[k] = Array.isArray(v) ? v[0] : v;
      }
      const webRes = await handler(webReq, { params: Promise.resolve(params) });
      await sendWebResponse(webRes, res);
    } catch (error) {
      console.error('api_handler_error', routePath, method, (error as Error)?.message);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Erro interno no servidor local.' });
      }
    }
  });
}

async function start() {
  const db = await getLocalDatabase();
  setActiveLocalDB(db);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  // Do NOT apply express.json() globally: raw PDF uploads & route handlers parse request streams directly.
  mount(app, '/api/state', stateRoute as unknown as Record<string, RouteHandler>);
  mount(app, '/api/actions', actionsRoute as unknown as Record<string, RouteHandler>);
  mount(app, '/api/export', exportRoute as unknown as Record<string, RouteHandler>);
  mount(app, '/api/notebooks', notebooksRoute as unknown as Record<string, RouteHandler>);
  mount(app, '/api/pdf-folders', pdfFoldersRoute as unknown as Record<string, RouteHandler>);
  mount(app, '/api/pdf-tutor', pdfTutorRoute as unknown as Record<string, RouteHandler>);
  mount(app, '/api/study-sync', studySyncRoute as unknown as Record<string, RouteHandler>);

  mount(app, '/api/pdfs', pdfsRoute as unknown as Record<string, RouteHandler>);
  mount(app, '/api/pdfs/:id/content', pdfContentRoute as unknown as Record<string, RouteHandler>);
  mount(app, '/api/pdfs/:id/reader', pdfReaderRoute as unknown as Record<string, RouteHandler>);
  mount(app, '/api/pdfs/:id/annotations/:annotationId', pdfAnnotationByIdRoute as unknown as Record<string, RouteHandler>);
  mount(app, '/api/pdfs/:id/annotations', pdfAnnotationsRoute as unknown as Record<string, RouteHandler>);
  mount(app, '/api/pdfs/:id', pdfByIdRoute as unknown as Record<string, RouteHandler>);

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd || !fs.existsSync(distDir)) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`EstudaPro server running on http://0.0.0.0:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start EstudaPro server:', err);
  process.exit(1);
});
