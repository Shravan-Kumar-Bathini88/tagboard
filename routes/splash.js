var express = require('express');
var router = express.Router();

// splashscreen for all zones
router.get('/', function(req, res, next) {

  switch(res.locals.device.splash) {
    case 'both':
      res.render('splashscreen');
      break;
    case 'primary':
      res.render('splashOne');
      break;
    case 'all':
      res.render('splashAll');
      break;
    default:
      res.render('splashscreen');
  }

  });
    
  module.exports = router;