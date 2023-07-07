var express = require('express');
var router = express.Router();

var knex = require('../database');
//var database = require('../database');

var name;

/* GET users listing. */
router.get('/', function(req, res, next) { res.json({details : res.locals.details}); });

router.get('/view', function(req, res, next){ 

  knex('tag_oz_minerals.register')
    .select('name')
    .orderBy('name')
    .then((rows) => {
      res.render('tag-history', {info:rows});
    })
    .catch(console.log);
    
})

router.post('/getEmployeeName', function(req, res){
  name = req.body.name;
  res.sendStatus(200);
});

router.get('/employee-history', function(req, res, next){
  console.log(name);

  knex('tag_oz_minerals.tag_history')
    .where('name', name)
    .select('*')
    .orderBy('time', 'desc')
    .then((rows) => {
      res.render('employee-view-history', {name, info:rows});
    })
    .catch(console.log);
})

module.exports = router;