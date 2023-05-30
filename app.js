var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
//var sassMiddleware = require('node-sass-middleware');
var bodyParser = require('body-parser');

//var indexRouter = require('./routes/index');
var aveaRouter  = require('./routes/avea');
//var usersRouter = require('./routes/users');
var api         = require('./routes/api');
//var addUser     = require('./routes/add-user');
var hmi_update  = require('./routes/hmi-update');
//var tag_history = require('./routes/tag-history');

var card_details  = require('./public/js/global').card_details;


var i18n = require('i18n');
var database = require('./database')
var trigger = require('./trigger')
var firefox = require('./firefox')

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
app.use(cookieParser());
// app.use(sassMiddleware({
//   src: path.join(__dirname, 'public'),
//   dest: path.join(__dirname, 'public'),
//   indentedSyntax: true, // true = .sass and false = .scss
//   sourceMap: true
// }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

app.use('*', (req, res, next) =>{
  res.locals.card_details = card_details;
  next();
});

//app.use('/', indexRouter);
app.use('/', aveaRouter);
//app.use('/users', usersRouter);
app.use('/api', api);
//app.use('/add-user', addUser);
app.use('/hmi-update', hmi_update);
//app.use('/tag-history', tag_history);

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
