var express = require('express');
var router = express.Router();
var knex = require('../database');
var hmi = require('../public/js/global').hmi;

// display hmi screen
router.get('/hmi', function(req, res, next) {
    res.render('hmi');
});

// TEST FUNCTION TO UPDATE HMI
router.post('/update', function(req, res){
  hmi.name = 'John Smith';
  hmi.date = '16/03/2023';
  hmi.time = '09:31:52';
  hmi.tag_in = 2;
  hmi.card_no = '1111';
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


  // updates to tagging system 
  // 1. check if newzone is full
  // 2. check if card is tagged into either of the zones for this HMI
  // 3. if not tagged into either then tag into default and flag alert
  // 4. if tagged into either then flip zone to the other zone
  // 5. if asset code was provided then assign that asset to the card



  knex('cards as c')
    .select([
      'c.code as id',
      'c.zone as tag_in', 
      'p.name as name', 
      'z.name as zone_name'
    ])
    .leftJoin('people as p', 'c.person', 'p.id')
    .leftJoin('zones as z', 'c.zone', 'z.id')
    .where('c.code', req.body.card_no)
    .then((rows) => {
      var skipped = false;

      if(rows.length === 0){
        // card not found
        return res.status(404).send('Card Not Found');
      }
      else if(!res.locals.device.zoneOne || !res.locals.device.zoneTwo){
        // no zones assigned to this HMI
        return res.status(404).send('Tagboard Zones Are Not Configured');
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
        if(newZone == res.locals.device.zoneOne && res.locals.zoneCounts.one >= res.locals.device.zoneOneSize) {
          // zone one is full
          return res.status(401).send('Zone Entry Failed\n   ' + res.locals.device.zoneOneName + ' Is At Capacity');
        }
        else if(newZone == res.locals.device.zoneTwo && res.locals.device.zoneTwoFull) {
          // zone two is full
          return res.status(401).send('Zone Entry Failed\n   ' + res.locals.device.zoneTwoName + ' Is At Capacity');
        }
        else {
          if(skipped) {
            knex('alerts')
              .insert({ code: 'TAG ' + rows[0].id, label: 'TAG: ' + rows[0].name + ' skipped from ' + rows[0].zone_name + ' to ' + res.locals.device.zoneOneName, state: 0, modified: knex.fn.now() })
              .onConflict('code')
              .merge()
              .then(() => {
                console.log('Alert added');
              })
              .catch(console.log);
          }

          // update card with new zone
          knex('cards')
            .where('code', req.body.card_no)
            .update({
              zone: newZone,
              chamber: null,
              // if asset code was provided then assign that asset to the card
              asset_code: (req.body.device ? req.body.device : null),
              timestamp: knex.fn.now(),
            })
            .then(() => {
              // update card history
              knex('card_history')
                .insert({
                  name: rows[0].name,
                  zone: newZone,
                  device_code: null,
                  timestamp: knex.fn.now(),
                })
                .then(() => {
                  return res.status(200).send('Tag Success');
                })
                .catch(console.log);
            })
            .catch(() => {return res.status(500).send('Unknown Asset Code');});
        }
      }
    })
    .catch(() => {return res.status(500).send('Database Error');});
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