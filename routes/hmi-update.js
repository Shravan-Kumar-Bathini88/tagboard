var express = require('express');
var router = express.Router();

var card_details = require('../public/js/global').card_details;
var knex = require('../database');

router.get('/', function(req, res, next) { 
    res.json({hmi:res.locals.hmi});
});

router.get('/preview', function(req, res, next) {
    res.render('hmi');
});

router.post('/clear_update', function(req, res){

  knex('register')
    .where('reader_id', req.body.card_no)
    .update('is_update', 0)
    .then(() => {res.sendStatus(200);})
    .catch(console.log);

});

module.exports = router;