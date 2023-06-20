var express = require('express');
var router = express.Router();

/* GET users listing. */
router.get('/', function(req, res, next) { res.json({details : res.locals.hmi}); });

router.get('/device', function(req, res, next) { res.json({device : res.locals.device}); });

router.get('/swipe-card', function(req, res, next){ res.json({card_details: res.locals.card_details});});

module.exports = router;