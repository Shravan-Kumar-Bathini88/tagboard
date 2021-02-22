var express = require('express');
var router = express.Router();

var database = require('../database');

var name;

/* GET users listing. */
router.get('/', function(req, res, next) { res.json({details : res.locals.details}); });

router.get('/view', function(req, res, next){ 
    database.getConnection()
    .then(conn => {
      conn.query('SELECT name FROM register ORDER BY name')
          .then(rows => {res.render('tag-history', {info:rows});})
          .then(conn.end)
          .catch(console.log)
    })
    .catch(console.log);
})

router.post('/getEmployeeName', function(req, res){
    name = req.body.name;
    res.sendStatus(200);
});

router.get('/employee-history', function(req, res, next){
    console.log(name);
    database.getConnection()
    .then(conn => {
      conn.query('SELECT * FROM tag_history where name=? ORDER by UNIX_TIMESTAMP(time) DESC', [name])
          .then(rows => {res.render('employee-view-history', {name, info:rows});})
          .then(conn.end)
          .catch(console.log)
    })
    .catch(console.log);
})

module.exports = router;