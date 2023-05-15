var express = require('express');
var database = require('../database');
const moment = require('moment');
var router = express.Router();
var hmi = require('../public/js/global').hmi;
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
  database.getConnection()
    .then(conn => {
      conn.query('SELECT name, reader_id, tag_in, date, time FROM register ORDER BY time DESC')
          .then(rows => {res.render('index', {info:rows});})
          .then(conn.end)
          .catch(console.log)
    })
    .catch(console.log);
});

router.post('/submit', function(req,res){
  console.log(req.body);
  res.redirect('/');
})

router.post('/update-database', function(req, res){
  database.getConnection()
    .then(conn => {
      conn.query('UPDATE register SET is_update = 0 WHERE reader_id=?', [req.body.card_no])
      .catch(console.log)
      .then(conn.end)
    })
    .then(() => {res.sendStatus(200);})
    .catch(console.log);
});

router.get('/login', function(req, res){
  const users = [
    {id:1, username:'admin'},
    {id:2, username:'support'},
  ];
  res.locals.isLocal = false;
  res.render('login',  {users: users});
});

// check php message from avea card reader -- UNUSED
router.get('/avea.html', function(req, res){
  if(req.query.cmd == 'REC'){
    var rec_no = req.query.recno;
    var avea_cmd = '<AVEA>REC_DEL='+zeroFill(Number(rec_no).toString(16), 4)+'</AVEA>';

    database.getConnection()
    .then(conn =>{
      conn.query('SELECT tag_in FROM register WHERE reader_id = ?', [req.query.code])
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
    .then(conn.end)})
    .catch(console.log)
    .then(() => {res.send(avea_cmd)}); 
  }
})

// check php message from avea card reader
router.get('/avea.php', function(req, res){
  is_exist = false;
  
  // Configure current time string
  let now = new Date();
  let date = now.getDate() + '/' + zeroFill((now.getMonth() + 1), 2) + '/' + now.getFullYear();
  var time = new Date().toLocaleTimeString('en-GB', {timeZone: "Australia/Perth"})

  // if message is a read card then check if card exists in database
  if(req.query.cmd == 'REC'){
    // format card number
    var rec_no = req.query.recno;
    var avea_cmd = '<AVEA>REC_DEL='+zeroFill(Number(rec_no).toString(16), 4)+'</AVEA>';
    
    _card_no = req.query.code;

    // check status of card in database
    database.getConnection()
    .then(conn =>{
      conn.query('SELECT tag_in FROM register WHERE reader_id = ?', [req.query.code])
        .then((rows) => {
          if(rows.length < 1){
            console.log("Card does not exist in register");
          }
          else{
            // if exists then set data to current scanned data
            hmi.name = rows[0].name;
            hmi.date = date;
            hmi.time = time;
            hmi.tag_in = rows[0].tag_in;
            hmi.card_no = req.query.code;
            hmi.is_update = 1;
          }
        })
    .then(conn.end)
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

