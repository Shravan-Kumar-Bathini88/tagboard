var express = require('express');
var router = express.Router();

var hmi = require('../public/js/global').hmi;
var database = require('../database');
const e = require('express');

// grab scanned card data
router.get('/', function(req, res, next) { 
    res.json({hmi: hmi});
});

// display hmi screen
router.get('/preview', function(req, res, next) {
    res.render('hmi');
});

// TEST FUNCTION TO UPDATE HMI
router.post('/update', function(req, res){
  hmi = {
    name:'Brad Thorp',
    date: '16/03/2023',
    time:'09:31:52',
    tag_in: 0,
    card_no: 9434766,
    is_update: 1
 }
  res.sendStatus(200);
});

// reset card data to blank
router.post('/clear_update', function(req, res){
  hmi = {
    name:'',
    date:-1,
    time:-1,
    tag_in:-1,
    card_no:-1,
    is_update:-1
 }
  res.sendStatus(200);
});

// update the database with the new tag status and lamp code
router.post('/update-database', function(req, res){

// check if the timestamp in tags is in the last 15 seconds
  database.getConnection()
  .then(conn => {
    conn.query('SELECT tags.timestamp, tags.sat_node FROM tags JOIN known_tags ON tags.tracking_id = known_tags.tracking_id WHERE known_tags.label = ?', [req.body.code])
    .then((rows) => {
      console.log(rows.length);
      if(rows.length > 0) {
        var date = new Date();
        var timestamp = date.getTime();
        var last_timestamp = rows[0].timestamp;
        var diff = timestamp - last_timestamp;

        // CHECK FOR SATELIITE NODE
        console.log(diff);
        if (diff < 15000) {
          // update the register table with new tag status and lamp id
          database.getConnection()
            .then(conn => {
              conn.query('UPDATE register SET tag_in = ?, lamp_code = ? WHERE reader_id=?', [(hmi.tag_in == 1 ? 0 : 1), req.body.code, hmi.card_no])
              .catch(console.log)
              .then(conn.end)
            })
            .then(() => {res.sendStatus(200);})
        } else {
          res.status(404).send('Lamp tracking not found');
        }
      } else {
       res.status(404).send('Lamp tracking not found');
      }
    })
  })
  .catch(console.log);
});

module.exports = router;