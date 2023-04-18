var express = require('express');
var router = express.Router();

var database = require('../database');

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

router.get('/manual-tag-off', function(req, res, next){
    res.render('manual-tag-off');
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

    database.getConnection()
    .then(conn => {
        if(req.body.is_exist == 'true'){
            console.log("Already Existing user");
            return Promise.all([
                conn.query('UPDATE card_manager SET name = ?, date = ? WHERE reader_id = ?', [name, ymd, card_no]),
                conn.query('UPDATE register SET cmd = ?, reader_ip = ?, date = ?, time = ?, rec_no = ?, zone = ? WHERE reader_id = ?', ['REC', '192.168.1.234', ymd, hms, '0', 'Outside', card_no])
            ])
            .then(conn.end);
        }
        else{
            console.log("Non Existing user");
            return Promise.all([
                conn.query('INSERT INTO card_manager (name, reader_id, date) VALUES(?,?,?)', [name, card_no, ymd]),
                conn.query('INSERT INTO register (cmd, reader_id, reader_ip, date, time, rec_no, zone) VALUES(?,?,?,?,?,?,?)', ['REC', card_no, '192.168.1.234', ymd, hms, '0', 'Outside'])
            ])
            .then(conn.end);
        }
    })
    .then(() => {res.sendStatus(200);})
    .catch(console.log)
});

router.post('/card-number', function(req, res){
    var card_no = req.body.card_no;
    card_details.card_no = req.body.card_no;
    console.log(card_details.card_no)
    database.getConnection()
        .then(conn=>{
          conn.query('SELECT * FROM register WHERE reader_id=?',[req.body.card_no])
          .then((rows) => {
                if(rows.length > 0){
                    card_details.is_exist = 'true';
              }
                else{
                    card_details.is_exist = 'false';
                }
          })
            .catch(console.log)
            .then(conn.end)
        })  
    console.log(card_details.is_exist);
    res.sendStatus(200);
})

router.post('change-zone', function(req, res){
    var date = new Date().toLocaleDateString("en-GB", {timeZone: "Australia/Perth"})
    var time = new Date().toLocaleTimeString("en-GB", {timeZone: "Australia/Perth"})
    card_details.card_no = req.body.card_no;
    console.log(card_details.card_no)
    database.getConnection()
        .then(conn=>{
            conn.query('UPDATE register SET zone = ?, date=?, time=? WHERE reader_id=?', [req.body.zone, date, time, card_details.card_no])
            .catch(console.log)
            .then(conn.end)
        })  
    console.log(card_details.is_exist);
    res.sendStatus(200);
})
module.exports = router;