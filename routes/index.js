var express = require('express');
var database = require('../database');
const moment = require('moment');
var router = express.Router();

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

router.get('/login', function(req, res){
  const users = [
    {id:1, username:'admin'},
    {id:2, username:'support'},
  ];
  res.locals.isLocal = false;
  res.render('login',  {users: users});
});

module.exports  = router;

