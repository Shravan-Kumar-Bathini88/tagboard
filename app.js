var createError = require('http-errors');
var express = require('express');
var session = require('express-session');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
//var sassMiddleware = require('node-sass-middleware');
var bodyParser = require('body-parser');
var passport = require('passport');

var indexRouter = require('./routes/index');
var aveaRouter  = require('./routes/avea');
//var usersRouter = require('./routes/users');
var api         = require('./routes/api');
//var addUser     = require('./routes/add-user');
var hmi_update  = require('./routes/hmi-update');
//var tag_history = require('./routes/tag-history');
var card_details  = require('./public/js/global').card_details;

const HMI_ID = 1;

var i18n = require('i18n');
var knex = require('./database');
var trigger = require('./trigger');
var auth = require('./auth');
var firefox = require('./firefox')

var sessionOptions = {
  key : 'Session Cookie',
  secret: 'secret', 
  resave: true, 
  saveUninitialized: true,
  cookie : { secure : false, maxAge : 900000 }
}

i18n.configure({
  directory : __dirname + '/locales',
  defaultLocale : 'en-AU',
  cookie : 'Language',
});

var app = express();

app.use(i18n.init);

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser(sessionOptions.secret));
// app.use(sassMiddleware({
//   src: path.join(__dirname, 'public'),
//   dest: path.join(__dirname, 'public'),
//   indentedSyntax: true, // true = .sass and false = .scss
//   sourceMap: true
// }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

app.use(session(sessionOptions));
app.use(passport.session());
app.use(passport.initialize());

app.use('*', (req, res, next) =>{
  res.locals.card_details = card_details;
  next();
});

app.use('*', (req, res, next) =>{
  // grab the current device details from the database
  knex('hmi')
    .select([
      'hmi.*',
      'z1.name as zoneOneName',
      'z2.name as zoneTwoName',
      'z1.colour as zoneOneColour',
      'z2.colour as zoneTwoColour',
    ]) 
    .leftJoin('zones as z1', 'hmi.zoneOne', 'z1.id')
    .leftJoin('zones as z2', 'hmi.zoneTwo', 'z2.id')
    .where('id', HMI_ID)
    .then((rows) => {
      res.locals.device = rows[0];
    })
    .catch(console.log)
  next();
});

app.use('/', indexRouter);
app.use('/avea', aveaRouter);
//app.use('/main', auth.isUser, mainRouter)
//app.use('/users', auth.isUser, usersRouter);
app.use('/api', auth.isUser, api);
//app.use('/add-user', auth.isUser, addUser);
app.use('/hmi-update', hmi_update);
//app.use('/tag-history', auth.isUser, tag_history);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
