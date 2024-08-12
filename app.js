var createError = require('http-errors');
var express = require('express');
var expressWs = require('express-ws');
var session = require('express-session');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var bodyParser = require('body-parser');
var passport = require('passport');
var fs = require('fs');

var app = express();
var appWs = expressWs(app);

module.exports.appWs = appWs;

var api         = require('./routes/api');
var indexRouter = require('./routes/index');
var aveaRouter  = require('./routes/avea');
var hmi_update  = require('./routes/hmi-update');
var splashScreen = require('./routes/splash');

app.listen(1337, () => {
  console.log('Listening on port 1337');
});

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

setInterval(() => {

  // change to not use on conflict
  knex('hmis')
    .select('*')
    .where('id', HMI_ID)
    .then((rows) => {
      if(rows.length == 0) {
        knex('hmis')
          .insert({
            id: HMI_ID,
            name: 'HMI ' + HMI_ID,
            modified: knex.fn.now(),
          })
          .then(() => {
            console.log('HMI ID updated');
          })
          .catch(console.log);
      }
      else {
        knex('hmis')
          .where('id', HMI_ID)
          .update({
            name: 'HMI ' + HMI_ID,
            modified: knex.fn.now(),
          })
          .then(() => {
            console.log('HMI ID updated');
          })
          .catch(console.log);
      }
    })
    .catch(console.log);
}, 60000);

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
      'ch.name AS chamberName',
    ]) 
    .leftJoin('zones as z1', 'hmis.zoneOne', 'z1.id')
    .leftJoin('zones as z2', 'hmis.zoneTwo', 'z2.id')
    .leftJoin('chambers as ch', 'hmis.chamber', 'ch.id')
    .where('hmis.id', HMI_ID)
    .then((rows) => {

          // grab hmi info or use inserted info
          if(rows.length == 0) {
            res.locals.device = {id: HMI_ID, name: 'HMI ' + HMI_ID};
          }
          else {
            res.locals.device = rows[0];
          }

          next();
    })
    .catch((err) => {
      console.log(err);
      next();
    });
});

// grab zones list for splashscreens
app.use('', (req, res, next) => {
  knex('zones')
  .select('*')
  .then(results => {
    res.locals.zones = results;
    next();
  })
  .catch((err) => {
    console.log(err);
    next();
  });
});

// grab register data for splashscreens
app.use('', (req, res, next) => {
  knex('cards AS c')
  .select([
    'c.code AS code',
    'c.zone AS tag_zone',
    'c.timestamp AS timestamp',
    'p.id AS person',
    'p.name AS name',
    'p.job AS job',
    'ch.id AS chamber',
    'ch.name AS chamber_name',
    'ch.zone AS zone',
  ])
  .orderBy('c.timestamp', 'desc')
  .innerJoin('people AS p', 'c.person', 'p.id')
  .leftJoin('chambers AS ch', 'c.chamber', 'ch.id')
  .then(results => {
    res.locals.register = results;
    
    res.locals.zoneCardCount = [];
    res.locals.registerOne = [];
    res.locals.registerTwo = [];
    for(var i = 0; i < res.locals.zones.length; i++) {
      res.locals.zoneCardCount[res.locals.zones[i].id] = 0;
    }
    for(var i = 0; i < results.length; i++) {
      res.locals.zoneCardCount[results[i].tag_zone] += 1;

      if(results[i].tag_zone == res.locals.device.zoneOne) {
        res.locals.registerOne.push(results[i]);
      }
      if(results[i].tag_zone == res.locals.device.zoneTwo) {
        res.locals.registerTwo.push(results[i]);
      }
    }

    next();
  })
  .catch((err) => {
    console.log(err);
    next();
  });
});

// calculate number of people currently in the HMI zones
app.use('*', (req, res, next) => {
  var zoneCounts = {};

  zoneCounts.one = res.locals.registerOne.length;
  zoneCounts.two = res.locals.registerTwo.length;

  res.locals.zoneCounts = zoneCounts;

  next();
});

app.use('', (req, res, next) => {
  knex('params')
    .select('*')
    .where('key', 'numpad')
    .then((rows) => {
      if((rows[0] ? rows[0].value : '') == 'true') {
        res.locals.device.numpad = true;
      }
      else {
        res.locals.device.numpad = false;
      }
      next();
    })
    .catch((err) => {
      console.log(err);
      next();
    });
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

module.exports.app = app;
