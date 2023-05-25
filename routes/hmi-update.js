var express = require('express');
var router = express.Router();

var hmi = require('../public/js/global').hmi;
var database = require('../database');
const e = require('express');

const HOME_NODE = 2;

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
  hmi.name = 'Brad Thorp';
  hmi.date = '16/03/2023';
  hmi.time = '09:31:52';
  hmi.tag_in = 1;
  hmi.card_no = 9434569;
  hmi.is_update = 1;
  
  res.sendStatus(200);
});

// reset card data to blank
router.post('/clear_update', function(req, res){
  hmi.name = '';
  hmi.date = -1;
  hmi.time = -1;
  hmi.tag_in = -1;
  hmi.card_no = -1;
  hmi.is_update = -1;

  res.sendStatus(200);
});

// update the database with the new tag status and lamp code
router.post('/tag_on', function(req, res){

// check if the timestamp in tags is in the last 15 seconds
  database.getConnection()
  .then(conn => {
    conn.query('SELECT tags.timestamp, tags.node FROM tags INNER JOIN known_tags ON tags.tracking_id = known_tags.tracking_id WHERE known_tags.code = ? ORDER BY tags.timestamp', [req.body.code])
    .then((rows) => {
      console.log(rows.length + ' ' + req.body.code + ' ' + req.body.reader_id);
      if(rows.length > 0) {
        var now = new Date();
        var timestamp = now.getTime();
        var last_timestamp = rows[0].timestamp;
        var diff = timestamp - last_timestamp;
        
        // check comparison works -------------------------------------------------------------------------------------------------------------

        // if the tag is in the last 15 seconds and sat node is correct then update the register table ---- MUST SET HOME NODE
        if (diff < 15000 && rows[0].node == HOME_NODE) {
          
          database.getConnection()
            .then(conn => {
              // grab cards with same lamp code assigned
              conn.query('SELECT * FROM cards WHERE lamp_code = ?', [req.body.code])
              .then((rows) => {
                // if there are no cards with the same lamp code assigned then update the register table with new tag status and lamp id
                console.log(rows[0]);
                if (rows.length == 0 || (rows.length >= 1 && rows[0].tag_in == 0)) {

                  // update the register table with new tag status and lamp id
                  database.getConnection()
                    .then(conn => {
                      // first remove all other cards from the lamp
                      conn.query('UPDATE cards SET lamp_code = NULL WHERE lamp_code = ?', [req.body.code])
                      .then(() => {
                                conn.query('UPDATE cards SET tag_in = ?, timestamp = CURRENT_TIMESTAMP, lamp_code = ? WHERE code=?', [1, req.body.code, req.body.reader_id])
                      })
                      .then(() => {
                                conn.query('INSERT INTO card_history (name, tag_status, time, lamp_code) VALUES (?, ?, CURRENT_TIMESTAMP, ?)', [req.body.name, 1, req.body.code])
                      })
                      .catch(console.log)
                      .finally(conn.end);
                    })
                    .then(() => {res.sendStatus(200);})
                    .catch(console.log);
                
                } else {
                  res.status(404).send('Lamp Already Assigned');
                }
            })
            .catch(console.log)
            .finally(conn.end);
          });
        } else {
          res.status(404).send('Lamp Tracking Not Found');
        }
      } else {
       res.status(404).send('Lamp Does Not Exist');
      }
    })
  })
  .catch(console.log);
});

// update the database with the new tag status and lamp code
router.post('/tag_off', function(req, res){
  // update the register table with new tag status and clear lamp id
  database.getConnection()
    .then(conn => {
      return Promise.all([
        conn.query('UPDATE cards SET tag_in = ?, timestamp = CURRENT_TIMESTAMP WHERE code=?', [0, req.body.reader_id]),
        conn.query('INSERT INTO card_history (name, tag_status, time) VALUES (?, ?, CURRENT_TIMESTAMP)', [req.body.name, 0]),
      ])
      .catch(console.log)
      .then(conn.end)
    })
    .then(res.sendStatus(200))
    .catch(console.log);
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

module.exports = router;