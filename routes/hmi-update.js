var express = require('express');
var router = express.Router();

var hmi = require('../public/js/global').hmi;
var card_details = require('../public/js/global').card_details;
var knex = require('../database');

const HOME_NODE = 2;

// grab scanned card data
router.get('/', function(req, res, next) { 
    res.json({hmi: hmi, device: res.locals.device});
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

// tag card on - changing zone instead of tag on/off
router.post('/tag-on', function(req, res){

  knex('cards as c')
    .select([
      'c.tag_in as tag_in', 
      'c.name as name', 
      'z.name as zone_name'
    ])
    .leftJoin('zones as z', 'cards.tag_in', 'z.id')
    .where('code', req.body.card_no)
    .then((rows) => {
      var newZone = '';

      // check if card is tagged into either of the zones for this HMI
      if(rows[0].tag_in == res.locals.device.zoneOne){
        // flip zone to the first zone - this is also the default zone
        newZone = res.locals.device.zoneOne;
      }
      else if(rows[0].tag_in == res.locals.device.zoneTwo){
        // flip zone to the second zone
        newZone = res.locals.device.zoneTwo;
      }
      else{
        // not tagged into either so tag into default and flag alert
        newZone = res.locals.device.zoneOne;

        knex('alerts')
          .insert({ state: 0, code: 'TAG', label: rows[0].name + ' skipped from ' + rows[0].zone_name + ' to ' + res.locals.device.zoneOne, modified: knex.fn.now() })
          .then(() => {
            console.log('Alert added');
          }
        );
      }

      // update card with new zone
      knex('cards')
        .where('code', req.body.card_no)
        .update({
          tag_in: newZone,
          timestamp: knex.fn.now(),
        })
        .then(() => {
          // update card history
          knex('card_history')
            .insert({
              name: rows[0].name,
              tag_status: newZone,
              time: knex.fn.now(),
            })
            .then(() => {
              res.sendStatus(200);
            })
        });
    })
    .catch(res.status(500).send('Database error'));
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