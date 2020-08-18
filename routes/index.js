var express = require('express');
var database = require('../database');
var router = express.Router();
var details = require('../public/js/global').details;
var card_details = require('../public/js/global').card_details;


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
          .then(rows => {
            res.render('index', {info:rows});
            conn.end();
          })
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
      //conn.query('INSERT INTO register (cmd, reader_id, reader_ip, date, time, rec_no, tag_in) VALUES(?, ?, ?, ?, ?, ?, ?)',
                //[req.query.cmd, req.query.code, req.query.id, req.query.date, req.query.time, req.query.recno, tag_in])
      conn.query('SELECT tag_in FROM register WHERE reader_id = ?', [req.query.code], (err, res) => {conn.end()})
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
              .then((rows) => {
                conn.end();
              })
            .catch(console.log)
            .then(conn.query('SELECT name FROM card_manager WHERE reader_id = ?', [req.query.code])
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
                  conn.end();
              })}))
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
  }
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

