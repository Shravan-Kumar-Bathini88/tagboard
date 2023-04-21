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

  knex('register')
    .innerJoin('card_manager', 'register.reader_id', 'card_manager.reader_id')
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

  knex('register')
    .where('reader_id', req.body.card_no)
    .update('is_update', 0)
    .then(() => {
      res.sendStatus(200);
    })
    .catch(console.log);

});

router.get('/avea.html', function(req, res){
  if(req.query.cmd == 'REC'){
    var rec_no = req.query.recno;
    var avea_cmd = '<AVEA>REC_DEL='+zeroFill(Number(rec_no).toString(16), 4)+'</AVEA>';

    knex('register')
      .where('reader_id', req.query.code)
      .select('zone')
      .then((rows) => {
        if(rows.length < 1){
          card_details.is_exist = false;
          card_details.card_no = req.query.code;
        }
        else{
          card_details.is_exist = true;
          card_details.card_no = req.query.code;
        }
      })
      .then(() => {res.send(avea_cmd)})
      .catch(console.log);

  }
})

router.get('/avea.php', function(req, res){
  is_exist = false;
  

  let now = new Date();
  let date = now.getDate() + '/' + zeroFill((now.getMonth() + 1), 2) + '/' + now.getFullYear();
  var time = new Date().toLocaleTimeString('en-GB', {timeZone: "Australia/Perth"})

  if(req.query.cmd == 'REC'){
    var rec_no = req.query.recno;
    var avea_cmd = '<AVEA>REC_DEL='+zeroFill(Number(rec_no).toString(16), 4)+'</AVEA>';
    
    _card_no = req.query.code;

    knex('register')
      .where('reader_id', req.query.code)
      .select('zone')
      .then((rows) =>{

        if(rows.length < 1){
          console.log("Card does not exist in register");
        }
        else{
          console.log(rows[0]);

          // define the two zones for this tagboard
          // else term is the default zone
          var newZone;
          if(rows[0].zone == 'Outside') {
            newZone = 'Green';
          }
          else {
            newZone = 'Outside';
          }

          knex('card_manager')
            .where('reader_id', req.query.code)
            .select('name')
            .then((rows1) => {

              knex('register')
                .insert({
                  name: rows1[0].name,
                  zone: newZone,
                  date: date,
                  time: time,
                  is_update: 1,
                })
                .catch(console.log);

              knex('tag_history')
                .insert({
                  name: rows1[0].name,
                  tag_zone: rows[0].zone,
                  time: time + " " + date,
                })
                .catch(console.log);

            })
            .catch(console.log);

        }
      })
      .then(() => {
        res.send(avea_cmd)
      })    
      .catch(console.log);
          
  }
  else if(req.query.cmd == 'PU'){
    var d = new Date;
    var d_str = d.getFullYear()+'-'+(zeroFill(d.getMonth()+1, 2))+'-'+zeroFill(d.getDate(), 2)+' '+zeroFill(d.getHours(), 2)+':'
                +zeroFill(d.getMinutes(), 2)+':'+zeroFill(d.getSeconds(), 2);
    console.log(d_str);
    res.send('<AVEA>CK='+d_str+'</AVEA>');
    //res.send('<AVEA>WS=172.020.192.065IP=192.168.001.220GW=172.020.192.001</AVEA>');
    //res.send('<AVEA>EXT=5</AVEA>');
    //res.send('<AVEA>WS=172.020.192.065</AVEA>');
    //res.send('<AVEA>PT=00024</AVEA>');
  }
  /*else if(req.query.cmd == 'HB'){
    if(req.query.dhcp == 1){
      res.send('<AVEA>HB=0000</AVEA>');
    }
  }*/
});

function zeroFill( number, width )
{
  width -= number.toString().length;
  if ( width > 0 )
  {
    return new Array( width + (/\./.test( number ) ? 2 : 1) ).join( '0' ) + number;
  }
  return number + ""; // always return a string
}

module.exports  = router;

