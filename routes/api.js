var express = require('express');
var router = express.Router();
var hmi = require('../public/js/global').hmi;

/* GET users listing. */
router.get('/', function(req, res, next) { res.json({hmi: hmi, device: res.locals.device}); });

module.exports = router;