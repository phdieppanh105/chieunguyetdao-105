import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  // Safe YouTube oEmbed metadata lookup (strictly validates 11-char YouTube video ID to prevent SSRF)
  app.get('/api/youtube/oembed', async (req, res) => {
    const rawId = typeof req.query.videoId === 'string' ? req.query.videoId.trim() : '';
    if (!/^[a-zA-Z0-9_-]{11}$/.test(rawId)) {
      res.status(400).json({error: 'Invalid YouTube video ID'});
      return;
    }

    const targetUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${rawId}`,
    )}&format=json`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const response = await fetch(targetUrl, {
        signal: controller.signal,
        headers: {'User-Agent': 'ChieuNguyetDao/1.0'},
      });
      clearTimeout(timeout);

      if (!response.ok) {
        res.status(404).json({error: 'Video metadata not found'});
        return;
      }

      const data = (await response.json()) as {title?: string; author_name?: string};
      res.json({
        videoId: rawId,
        title: typeof data.title === 'string' ? data.title.slice(0, 200) : '',
        author_name: typeof data.author_name === 'string' ? data.author_name.slice(0, 150) : '',
      });
    } catch {
      res.status(502).json({error: 'Unable to fetch YouTube metadata'});
    }
  });

  if (!isProd) {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {middlewareMode: true, hmr: false, ws: false},
      appType: 'spa',
    });

    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code
          .replace('transport.connect(createHMRHandler(handleMessage));', '/* HMR disabled */')
          .replace('setupForwardConsoleHandler(transport, forwardConsole);', '/* Console forward disabled */')
          .replace('let isConnected = !invokeableTransport.connect;', 'let isConnected = true;')
          .replace('wsTransport.send(data);', '/* ws send disabled */');
        res.type('application/javascript').send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, {maxAge: '1d'}));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
