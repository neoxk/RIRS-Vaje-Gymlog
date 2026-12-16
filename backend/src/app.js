const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo').default;

const authRoutes = require('./routes/auth');
const vajeRoutes = require('./routes/vaje');
const nacrtiRoutes = require('./routes/nacrti');
const claniRoutes = require('./routes/clani');
const treningiRoutes = require('./routes/treningi');
const napredekRoutes = require('./routes/napredek');

function createApp() {
  const app = express();

  app.use(express.json());

  app.use(
    session({
      secret: process.env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({
        mongoUrl: process.env.MONGODB_URI,
      }),
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 24,
      },
    })
  );

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/vaje', vajeRoutes);
  app.use('/api/nacrti', nacrtiRoutes);
  app.use('/api/clani', claniRoutes);
  app.use('/api/treningi', treningiRoutes);
  app.use('/api/napredek', napredekRoutes);

  return app;
}

module.exports = createApp;
