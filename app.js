var createError = require('http-errors');
var express = require('express');
var session = require('express-session');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var bodyParser = require('body-parser');
var passport = require('passport');
var fs = require('fs');

var indexRouter = require('./routes/index');
var aveaRouter  = require('./routes/avea');
var api         = require('./routes/api');
var hmi_update  = require('./routes/hmi-update');
var splashScreen = require('./routes/splash');

var card_details  = require('./public/js/global').card_details;

// generate an id for the HMI or grab one from included text file
var HMI_ID = null;

try{
  // check the included text file for an HMI ID
  fs.readFile('./hmi_id.txt', (err, contents) => {

    if(err) {
      // error if the file doesn't exist
      // generate a random ID and save it to the included text file
      var id = Math.floor(Math.random() * 10000).toString();
      fs.writeFile('./hmi_id.txt', id, (err) => {
        if(err) throw err;
        console.log('HMI ID file created');
      });

      HMI_ID = id;
    }
    else {
      // grab the HMI ID from the text file
      console.log("HMI ID: " + contents.toString());
      HMI_ID = contents.toString();
    }
  });
} catch (err) {

  console.log("Error reading HMI ID file: ");
  throw err;

}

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

app.use('*', (req, res, next) => {
  res.locals.hmi_id = HMI_ID;
  next();
});

app.use('*', (req, res, next) =>{
  // grab the current device details from the database
  knex('hmis')
    .select([
      'hmis.*',
      'z1.name as zoneOneName',
      'z2.name as zoneTwoName',
      'z1.colour as zoneOneColour',
      'z2.colour as zoneTwoColour',
      'z1.size as zoneOneSize',
      'z2.size as zoneTwoSize',
    ]) 
    .leftJoin('zones as z1', 'hmis.zoneOne', 'z1.id')
    .leftJoin('zones as z2', 'hmis.zoneTwo', 'z2.id')
    .where('hmis.id', HMI_ID)
    .then((rows) => {
      if(rows.length === 0){
        // if the HMI ID doesn't exist in the database, create it
        knex('hmis')
          .insert({
            id: HMI_ID,
            name: 'HMI ' + HMI_ID,
            modified: knex.fn.now(),
          })
          .then(() => {
            res.locals.device = {id: HMI_ID, name: 'HMI ' + HMI_ID};
            next();
          })
          .catch(console.log);
      }
      else {
        // update the last modified time of the HMI
        knex('hmis')
          .update({
            modified: knex.fn.now(),
          })
          .where('id', HMI_ID)
          .catch(console.log);

        res.locals.device = rows[0];
        next();
      }
    })
    .catch(console.log)
});

  // calculate number of people currently in the HMI zones
app.use('*', (req, res, next) => {
  var oneCount = 0;
  var twoCount = 0;

  knex('cards')
    .select([
      'cards.zone',
    ])
    .innerJoin('people', 'cards.person', 'people.id')
    .then((rows) => {
      for(var i = 0; i < rows.length; i++){
        if(rows[i].tag_in === res.locals.device.zoneOne){
          oneCount++;
        }
        else if(rows[i].tag_in === res.locals.device.zoneTwo){
          twoCount++;
        }
      }

      if(oneCount >= res.locals.device.zoneOneSize && res.locals.device.zoneOneSize !== -1){
        res.locals.device.zoneOneFull = true;
      }
      else {
        res.locals.device.zoneOneFull = false;
      }

      if(twoCount >= res.locals.device.zoneTwoSize && res.locals.device.zoneTwoSize !== -1){
        res.locals.device.zoneTwoFull = true;
      }
      else {
        res.locals.device.zoneTwoFull = false;
      }

      next();
    })
    .catch(console.log);
});

// grab register data for splashscreens
app.use('', (req, res, next) => {
  knex('cards AS c')
  .select([
    'c.code AS code',
    'c.zone AS tag_zone',
    'p.id AS person',
    'p.name AS name',
    'p.job AS job',
    'ch.id AS chamber',
    'ch.name AS chamber_name',
    'ch.zone AS zone',
  ])
  .where('c.zone', res.locals.device.zoneOne)
  .innerJoin('people AS p', 'c.person', 'p.id')
  .leftJoin('chambers AS ch', 'c.chamber', 'ch.id')
  .then(results => {
    res.locals.register = results;
    next();
  })
  .catch(console.log);
});

// grab chambers list for splashscreens
app.use('', (req, res, next) => {
  knex('chambers')
  .select([
    'chambers.id AS id',
    'chambers.name AS name',
    'chambers.zone AS zone',
  ])
  .where('chambers.zone', res.locals.device.zoneOne)
  .then(results => {
    res.locals.chambers = results;
    next();
  })
  .catch(console.log);
});

//app.use('/', indexRouter);
app.use('/', aveaRouter);
app.use('/splash', splashScreen);
app.use('/api', api);
app.use('/hmi-update', hmi_update);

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
