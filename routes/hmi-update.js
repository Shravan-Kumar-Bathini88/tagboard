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
  hmi.name = 'Brian';
  hmi.date = '16/03/2023';
  hmi.time = '09:31:52';
  hmi.tag_in = 15;
  hmi.card_no = 'D49A6501';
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
router.post('/tag_on', function(req, res){
  knex('tag_oz_minerals.cards as c')
    .select([
      'c.tag_in as tag_in', 
      'p.name as name', 
      'z.name as zone_name'
    ])
    .leftJoin('tag_oz_minerals.people as p', 'c.person', 'p.id')
    .leftJoin('tag_oz_minerals.zones as z', 'c.tag_in', 'z.id')
    .where('c.code', req.body.card_no)
    .then((rows) => {
      var skipped = false;

      if(rows.length === 0){
        // card not found
        res.status(404).send('Card Not Found');
      }
      else if(!res.locals.device.zoneOne || !res.locals.device.zoneTwo){
        // no zones assigned to this HMI
        res.status(404).send('Tagboard Zones Are Not Configured');
      }
      else{
        var newZone = '';

        // check if card is tagged into either of the zones for this HMI
        if(rows[0].tag_in == res.locals.device.zoneOne){
          // flip zone to the first zone - this is also the default zone
          newZone = res.locals.device.zoneTwo;
        }
        else if(rows[0].tag_in == res.locals.device.zoneTwo){
          // flip zone to the second zone
          newZone = res.locals.device.zoneOne;
        }
        else{
          // not tagged into either so tag into default and flag alert
          skipped = true;
          newZone = res.locals.device.zoneOne;
        }

        //check if newzone is full
        if(newZone == res.locals.device.zoneOne && res.locals.device.zoneOneFull) {
          // zone one is full
          res.status(401).send('Zone Entry Failed\n   ' + res.locals.device.zoneOneName + ' Is At Capacity');
        }
        else if(newZone == res.locals.device.zoneTwo && res.locals.device.zoneTwoFull) {
          // zone two is full
          res.status(401).send('Zone Entry Failed\n   ' + res.locals.device.zoneTwoName + ' Is At Capacity');
        }
        else {
          if(skipped) {
            knex('tag_oz_minerals.alerts')
              .insert({ state: 0, code: 'TAG', label: rows[0].name + ' skipped from ' + rows[0].zone_name + ' to ' + res.locals.device.zoneOneName, modified: knex.fn.now() })
              .then(() => {
                console.log('Alert added');
              });
          }

          // update card with new zone
          knex('tag_oz_minerals.cards')
            .where('code', req.body.card_no)
            .update({
              tag_in: newZone,
              chamber: null,
              timestamp: knex.fn.now(),
            })
            .then(() => {
              // update card history
              knex('tag_oz_minerals.card_history')
                .insert({
                  name: rows[0].name,
                  tag_status: newZone,
                  time: knex.fn.now(),
                })
                .then(() => {
                  res.sendStatus(200);
                })
            });
        }
      }
    })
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