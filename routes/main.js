var express = require('express');
var knex = require('../database');
const moment = require('moment');
var router = express.Router();
var details = require('../public/js/global').details;
var card_details = require('../public/js/global').card_details;
var server_ip = require('../public/js/global').server_ip;

var _status;
var _name;
var _date;
var _time;
var _card_no = -1;
//is_update = false;

/* GET home page. */
router.get('/', function(req, res, next) {

  knex('tag_oz_minerals.register')
    .innerJoin('tag_oz_minerals.card_manager', 'register.reader_id', 'card_manager.reader_id')
    .select('card_manager.name', 'register.reader_id', 'register.zone', 'register.date', 'register.time')
    .orderBy('time', 'desc')
    .then((rows) => {
      res.render('index', {info:rows});
    })
    .catch(console.log);

});

router.post('/submit', function(req,res){
  console.log(req.body);
  res.redirect('/');
})

router.post('/update-database', function(req, res){

  knex('tag_oz_minerals.register')
    .where('reader_id', req.body.card_no)
    .update('is_update', 0)
    .then(() => {
      res.sendStatus(200);
    })
    .catch(console.log);

});

module.exports  = router;

