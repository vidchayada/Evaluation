const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const expressLayouts = require('express-ejs-layouts');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');

const app = express();

app.use(helmet({
  contentSecurityPolicy: false,
}));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'view'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');

app.use(express.static(path.join(__dirname, 'public')));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

app.use(session({
  secret: process.env.SESSION_SECRET || 'change-this-in-production-please',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 8,
    httpOnly: true,           
    sameSite: 'lax',          
  }
}));

app.use(flash());

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 10,                   
  message: 'พยายาม login มากเกินไป กรุณารอ 15 นาทีแล้วลองใหม่',
  standardHeaders: true,
  legacyHeaders: false,
});


app.use((req, res, next) => {
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.csrfToken = '';
  next();
});

const stuRoute = require('./route/stuRoute');
const adminRoute = require('./route/adminRoute');

app.use('/login', loginLimiter);
app.use('/admin/login', loginLimiter);

app.use('/', stuRoute);
app.use('/admin', adminRoute);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});