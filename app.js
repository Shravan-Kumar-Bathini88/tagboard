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
var mainRouter = require('./routes/main');
var usersRouter = require('./routes/users');
var api         = require('./routes/api');
var addUser     = require('./routes/add-user');
var hmi_update  = require('./routes/hmi-update');
var tag_history = require('./routes/tag-history');

var card_details  = require('./public/js/global').card_details;


var i18n = require('i18n');
var database = require('./database');
var trigger = require('./trigger');
var auth = require('./auth');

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

app.use('*', (req, res, next) => {
  var hmi = {
    name:'',
    date:-1,
    time:-1,
    zone:'',
    card_no:-1,
    is_update:-1
 }

database.getConnection()
      .then(conn=>{
        conn.query('SELECT * FROM register WHERE is_update=1')
        .then((rows) => {
              if(rows.length > 0){
                hmi.name = rows[0].name;
                hmi.date = rows[0].date;
                hmi.time = rows[0].time;
                hmi.zone = rows[0].zone;
                hmi.card_no = rows[0].reader_id;
                hmi.is_update = rows[0].is_update;
                res.locals.hmi = hmi;
                next();
            }
              else{
                hmi.is_update = 0;
                res.locals.hmi = hmi;
                next();
              }
        })
          .catch(console.log)
          .then(conn.end)
      })   
});

app.use('*', (req, res, next) =>{
  res.locals.card_details = card_details;
  next();
});

app.use('/', indexRouter);
app.use('/main', auth.isUser, mainRouter)
app.use('/users', auth.isUser, usersRouter);
app.use('/api', auth.isUser, api);
app.use('/add-user', auth.isUser, addUser);
app.use('/hmi-update', hmi_update);
app.use('/tag-history', auth.isUser, tag_history);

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
