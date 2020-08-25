var express = require('express');
var database = require('../database');
var router = express.Router();
var details = require('../public/js/global').details;
var card_details = require('../public/js/global').card_details;
var server_ip = require('../public/js/global').server_ip;

var _status;
var _name;
var _date;
var _time;
var _card_no = -1;
is_update = false;

/* GET home page. */
router.get('/', function(req, res, next) {
  database.getConnection()
    .then(conn => {
      conn.query('SELECT card_manager.name, register.reader_id, register.tag_in, register.date, register.time FROM register INNER JOIN card_manager ON register.reader_id = card_manager.reader_id ORDER BY time DESC')
          .then(rows => {res.render('index', {info:rows});})
          .then(conn.end())
          .catch(console.log)
    })
    .catch(console.log);
});

router.post('/submit', function(req,res){
  console.log(req.body);
  res.redirect('/');
})

router.get('/hmi', function(req, res, next) {
  res.render('hmi', {tag_in:_status, name:_name, date:_date, time:_time});
});

router.get('/login', function(req, res){
  const users = [
    {id:1, username:'admin'},
    {id:2, username:'support'},
  ];
  res.locals.isLocal = false;
  res.render('login',  {users: users});
});

router.get('/avea.php', function(req, res){
  is_exist = false;

  if(req.query.cmd == 'REC'){
    var rec_no = req.query.recno;
    var avea_cmd = '<AVEA>REC_DEL='+zeroFill(Number(rec_no).toString(16), 4)+'</AVEA>';
    
    _card_no = req.query.code;

    database.getConnection()
    .then(conn =>{
      conn.query('SELECT tag_in FROM register WHERE reader_id = ?', [req.query.code])
        .then((rows) => {
          if(!rows.length){
            card_details.is_exist = false;
            card_details.card_no = req.query.code;
            console.log("Card does not exist in register");
            conn.end();
          }
          rows.forEach(element1 =>{
            console.log(element1);
            if(element1.tag_in == 0 || element1.tag_in == 1){
              conn.query('UPDATE register SET tag_in = !tag_in, date = ?, time = ? WHERE reader_id = ?', [req.query.date, req.query.time, req.query.code])
              .then(conn.end())
              .catch(console.log)
              .then(conn.query('SELECT name FROM card_manager WHERE reader_id = ?', [req.query.code])
              .then(conn.end())
              .catch(console.log) 
              .then((rows) => {rows.forEach(element =>{
                  _name = element.name;
                  _date = req.query.date;
                  _time = req.query.time;
                  _status = !element1.tag_in;
                  is_update = true;

                  details.name = element.name;
                  details.card_no = req.query.code;
                  details.status = !element1.tag_in;
                  details.date = req.query.date;
                  details.time = req.query.time;
                  details.is_update = true;

                  card_details.is_exist = true;
                  card_details.card_no = req.query.code;
                  conn.query('UPDATE hmi SET name=?, date=?, time=?, is_update=?, tag_in=?, card_no=?', [_name, _date, _time, 1, _status, _card_no])
              })}))
              .catch(console.log)
              .then(conn.end())
              .catch(console.log)
          }
        })
      })         
    })
    .catch(console.log);
    
    res.send(avea_cmd);
  }
  else if(req.query.cmd == 'PU'){
    var d = new Date;
    var d_str = d.getFullYear()+'-'+(zeroFill(d.getMonth()+1, 2))+'-'+zeroFill(d.getDate(), 2)+' '+zeroFill(d.getHours(), 2)+':'
                +zeroFill(d.getMinutes(), 2)+':'+zeroFill(d.getSeconds(), 2);
    console.log(d_str);
    res.send('<AVEA>CK='+d_str+'</AVEA>');
    //res.send('<AVEA>HB=0000</AVEA>');
    //res.send('<AVEA>WS=192.168.001.002</AVEA>');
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

