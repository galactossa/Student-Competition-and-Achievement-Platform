const cors = require('cors');
const cookieParser = require('cookie-parser');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const helmet = require('helmet');
const path = require('path');
const env = require('./config/env');
const routes = require('./routes');
const errorHandler = require('./middlewares/errorHandler');
const { error } = require('./utils/response');

const app = express();
const allowedClientOrigins = [
  env.clientUrl,
  ...(env.nodeEnv === 'production' ? [] : [
    'http://localhost:5173',
    'http://127.0.0.1:5173'
  ])
].filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedClientOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use('/uploads', (req, res, next) => {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(req.path);
  } catch {
    return error(res, 'Berkas tidak ditemukan.', 404);
  }
  const pathSegments = decodedPath.replace(/\\/g, '/').split('/').filter(Boolean);
  if (pathSegments.some((segment) => [
    'certificates',
    'achievements',
    'submissions',
    'students',
    'team-documents'
  ].includes(segment.toLowerCase()))) {
    return error(res, 'Berkas ini hanya tersedia melalui endpoint yang tervalidasi.', 404);
  }
  return next();
}, express.static(path.join(__dirname, '../uploads'), {
  setHeaders: (res) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  }
}));

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'SCAP API is running',
    data: { status: 'ok' }
  });
});

const createAuthRateLimiter = (limit) => rateLimit({
  windowMs: 60 * 1000,
  limit: env.nodeEnv === 'test' ? 1000 : limit,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Terlalu banyak permintaan. Silakan coba kembali satu menit lagi.',
    data: null
  }
});

app.use(
  ['/api/auth/register', '/api/auth/login', '/api/auth/forgot-password', '/api/auth/reset-password'],
  createAuthRateLimiter(10)
);
app.use('/api/auth/refresh', createAuthRateLimiter(30));
app.use('/api', routes);

app.use((_req, res) => error(res, 'Rute tidak ditemukan.', 404));
app.use(errorHandler);

module.exports = app;
