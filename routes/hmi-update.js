var express = require('express');
var router = express.Router();

var card_details = require('../public/js/global').card_details;
var database = require('../database');

router.get('/', function(req, res, next) { 
    res.json({hmi:res.locals.hmi});
});

router.get('/preview', function(req, res, next) {
    res.render('hmi');
});

router.post('/clear_update', function(req, res){
    var card_no = req.body.card_no;
    database.getConnection()
    .then(conn => {
        conn.query('UPDATE register SET is_update = 0 WHERE reader_id = ?', [card_no])
        .catch(console.log)
        .then(conn.end);
    })
})

module.exports = router;