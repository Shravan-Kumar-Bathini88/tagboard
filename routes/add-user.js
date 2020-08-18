var express = require('express');
var router = express.Router();

var card_details = require('../public/js/global').card_details;
var database = require('../database');

/* GET users listing. */
router.get('/', function(req, res, next) { res.json({details : res.locals.details}); });

router.get('/swipe-card', function(req, res, next){ 
    card_details.is_exist = false; 
    card_details.card_no = -1;
    res.render('swipe-card');
})

router.get('/enter-name', function(req, res, next){
    res.render('enter-name', {_card_details:card_details});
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
                conn.query('UPDATE card_manager SET name = ?, date = ? WHERE reader_id = ?', [name, ymd, card_no])
                .then(rows => {
                    conn.end();
                }),
                conn.query('UPDATE register SET cmd = ?, reader_ip = ?, date = ?, time = ?, rec_no = ?, tag_in = ? WHERE reader_id = ?', ['REC', '192.168.1.234', ymd, hms, '0', 0, card_no], (err, res) => {conn.end()})
                .then(rows => {
                    conn.end();
                })
            ]);
        }
        else{
            console.log("Non Existing user");
            return Promise.all([
                conn.query('INSERT INTO card_manager (name, reader_id, date) VALUES(?,?,?)', [name, card_no, ymd], (err, res) => {conn.end()})
                .then(rows => {
                    conn.end();
                }),
                conn.query('INSERT INTO register (cmd, reader_id, reader_ip, date, time, rec_no, tag_in) VALUES(?,?,?,?,?,?,?)', ['REC', card_no, '192.168.1.234', ymd, hms, '0', 0], (err, res) => {conn.end()})
                .then(rows => {
                    conn.end();
                })
            ]);
        }
    })
    .then(() => {res.sendStatus(200);})
    .catch(console.log);
});

router.post('/swipe-save-data', function(req, res){
    var card_no = req.body.card_no;
    console.log(card_no);
})

module.exports = router;