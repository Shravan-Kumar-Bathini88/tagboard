var express = require('express');
var router = express.Router();
const passport = require('passport');

// Routes to control authentication
//router.get('/loginredirect', function(req, res, next) { res.redirect('/login/?return=' + url.parse(req.headers.referer).pathname); });

router.get('/', function(req, res, next) { res.render('login'); });

router.get('/logout', function(req, res, next) { 
  req.logout();
  res.redirect('/');
  });

router.post('/login', passport.authenticate('ldapauth', {session: false}), (req, res, next) => { res.sendStatus(200); })

module.exports  = router;