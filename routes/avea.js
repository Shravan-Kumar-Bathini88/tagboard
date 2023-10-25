var express = require('express');
var database = require('../database');
const moment = require('moment');
var router = express.Router();
var hmi = require('../public/js/global').hmi;
var details = require('../public/js/global').details;
var card_details = require('../public/js/global').card_details;
var server_ip = require('../public/js/global').server_ip;

var _card_no = -1;

// check php message from avea card reader -- UNUSED
router.get('/avea.html', function(req, res){
  if(req.query.cmd == 'REC'){
    var rec_no = req.query.recno;
    var avea_cmd = '<AVEA>REC_DEL='+zeroFill(Number(rec_no).toString(16), 4)+'</AVEA>';
    
    database('cards')
      .select('zone')
      .where('code', req.query.code)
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
    .catch(console.log)
    .then(() => {res.send(avea_cmd)}); 
  }
});
  
// check php message from avea card reader
router.get('/avea.php', function(req, res){
  is_exist = false;

  console.log(req.query);
  
  // Configure current time string
  let now = new Date();
  let date = now.getDate() + '/' + zeroFill((now.getMonth() + 1), 2) + '/' + now.getFullYear();
  var time = new Date().toLocaleTimeString('en-GB', {timeZone: "Australia/Perth"})

  // if message is a read card then check if card exists in database
  if(req.query.cmd == 'CO'){
    // format card number
    //var rec_no = req.query.recno;
    var avea_cmd = '<html><body><AVEA>BEEP=1</AVEA></body></html>';
    
    _card_no = req.query.uid;

    // check status of card in database
    database('cards')
      .select('cards.*', 'people.name')
      .join('people', 'cards.person', 'people.id')
      .where('cards.code', req.query.uid)
      .then((rows) => {
        if(rows.length < 1){
          console.log("Card does not exist in register");

          // update new card table to allow easy registration of card
          database('new_card')
            .select('*')
            .where({ id: 1 })
            .then(results => {
              if(results.length == 0) {
                database('new_card')
                .insert({ id: 1, code: req.query.uid, hmi: res.locals.device.name })
                .catch(console.log);
              }
              else {
                database('new_card')
                .update({ code: req.query.uid, hmi: res.locals.device.name })
                .where({ id: 1 })
                .catch(console.log);
              }
            })
            .catch(console.log);

        }
        else{
          // if exists then set data to current scanned data
          hmi.name = rows[0].name;
          hmi.date = date;
          hmi.time = time;
          hmi.tag_in = rows[0].zone;
          hmi.card_no = req.query.uid;
          hmi.is_update = 1;
        }
      })
      .catch(console.log)
      .then(() => {res.send(avea_cmd)});         
  }
  // older version of card reader
  else if(req.query.cmd == 'REC') {
    // format card number
    var rec_no = req.query.recno;
    var avea_cmd = '<AVEA>REC_DEL='+zeroFill(Number(rec_no).toString(16), 4)+'</AVEA>';
    
    _card_no = req.query.code;

    // check status of card in database
    database('cards')
      .select('cards.*', 'people.name')
      .join('people', 'cards.person', 'people.id')
      .where('cards.code', req.query.code)
      .then((rows) => {
        if(rows.length < 1){
          console.log("Card does not exist in register");

          // update new card table to allow easy registration of card
          database('new_card')
            .select('*')
            .where({ id: 1 })
            .then(results => {
              if(results.length == 0) {
                database('new_card')
                .insert({ id: 1, code: req.query.code, hmi: res.locals.device.name })
                .catch(console.log);
              }
              else {
                database('new_card')
                .update({ code: req.query.code, hmi: res.locals.device.name })
                .where({ id: 1 })
                .catch(console.log);
              }
            })
            .catch(console.log);

        }
        else{
          // if exists then set data to current scanned data
          hmi.name = rows[0].name;
          hmi.date = date;
          hmi.time = time;
          hmi.tag_in = rows[0].zone;
          hmi.card_no = req.query.code;
          hmi.is_update = 1;
        }
      })
      .catch(console.log)
      .then(() => {res.send(avea_cmd)});     
  }
  // does something ?
  else if(req.query.cmd == 'PU'){
    var d = new Date;
    var d_str = d.getFullYear()+'-'+(zeroFill(d.getMonth()+1, 2))+'-'+zeroFill(d.getDate(), 2)+' '+zeroFill(d.getHours(), 2)+':'
                +zeroFill(d.getMinutes(), 2)+':'+zeroFill(d.getSeconds(), 2);
    console.log(d_str);
    res.send('<html><body><AVEA>MKEY=AD3F7D3F7D3F7MREAD=A04MAUTH=1</AVEA></body></html>');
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
  
  