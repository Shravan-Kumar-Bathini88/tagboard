var express = require('express');
var router = express.Router();

var knex = require('../database');

var card_details = {
  is_exist:false,
  card_no:-1
 }
/* GET users listing. */
router.get('/', function(req, res, next) { res.json({details : res.locals.details}); });

router.get('/swipe-card', function(req, res, next){ 
  res.render('swipe-card');
})

router.get('/enter-name', function(req, res, next){
  console.log(card_details.card_no);
  res.render('enter-name', {_card_details:card_details});
})

router.get('/manual-zone', function(req, res, next){
  res.render('manual-zone');
})

router.post('/save-data', function(req, res){
  var name = req.body.fname + ' ' + req.body.lname;
  var card_no = req.body.card_no;
  var  d = new Date();
  var month = d.getMonth();
  var ymd = d.getFullYear() + '-' + ++month + '-' + d.getDate();
  var hms = d.getHours() + ':' + d.getMinutes() + ':' + d.getSeconds();
  
  console.log(name);
  console.log(card_no);
  console.log(ymd);

  if(req.body.is_exist == 'true'){
    console.log("Already Existing user");

    knex('tag_oz_minerals.card_manager')
      .where('reader_id', card_no)
      .update({
        name: name,
        date: ymd,
      })
      .catch(console.log);

    knex('tag_oz_minerals.register')
      .where('reader_id', card_no)
      .update({
        cmd: 'REC',
        name: name,
        reader_ip: '192.168.1.234',
        date: ymd,
        time: hms,
        rec_no: 0,
        zone: 'Outside',
      })
      .then(() => {
        res.sendStatus(200);
      })
      .catch(console.log);

  }
  else{
    console.log("Non Existing user");

    knex('tag_oz_minerals.card_manager')
      .insert({
        name: name,
        reader_id: card_no,
        date: ymd,
      })
      .catch(console.log);

    knex('tag_oz_minerals.register')
      .insert({
        cmd: 'REC',
        name: name,
        reader_id: card_no,
        reader_ip: '192.168.1.234',
        date: ymd,
        time: hms,
        rec_no: 0,
        zone: 'Outside',
      })
      .then(() => {
        res.sendStatus(200);
      })
      .catch(console.log);

  }

});

router.post('/card-number', function(req, res){
  var card_no = req.body.card_no;
  card_details.card_no = req.body.card_no;
  console.log(card_details.card_no)

  knex('tag_oz_minerals.register')
    .where('reader_id', req.body.card_no)
    .select('*')
    .then((rows) => {
      if(rows.length > 0){
        card_details.is_exist = 'true';
      }
      else{
        card_details.is_exist = 'false';
      }
    })
    .catch(console.log);

  console.log(card_details.is_exist);
  res.sendStatus(200);
})

router.post('/change-zone', function(req, res){
  var date = new Date().toLocaleDateString("en-GB", {timeZone: "Australia/Perth"})
  var time = new Date().toLocaleTimeString("en-GB", {timeZone: "Australia/Perth"})
  card_details.card_no = req.body.card_no;
  console.log(card_details.card_no)

  knex('tag_oz_minerals.register')
    .where('reader_id', card_details.card_no)
    .update({
      zone: req.body.zone,
      date: date,
      time: time
    })
    .catch(console.log);

  console.log(card_details.is_exist);
  res.sendStatus(200);
})

module.exports = router;