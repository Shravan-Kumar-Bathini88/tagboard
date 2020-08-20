var express = require('express');
var router = express.Router();
var database = require('../database');

/* GET users listing. */
router.get('/', function(req, res, next) { res.json({details : res.locals.details}); });

router.get('/hmi', function(req, res, next) { 
    res.json({hmi:res.locals.hmi});
});

router.get('/swipe-card', function(req, res, next){ res.json({card_details: res.locals.card_details});});

module.exports = router;