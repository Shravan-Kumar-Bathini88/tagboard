var express = require('express');
var router = express.Router();

// splashscreen for all zones
router.get('/', function(req, res, next) {
    res.render('splashscreen');
  });
    
  module.exports = router;