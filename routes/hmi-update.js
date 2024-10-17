var express = require('express');
var router = express.Router();
var sqlite = require('../database-cache');
var knex = require('../database');

// display hmi screen
router.get('/hmi', function (req, res, next) {
  res.render('hmi');
});

// tag card on - changing zone instead of tag on/off
router.post('/tag_on', function (req, res) {
    console.log(res.locals.device);




  switch (res.locals.device.type) {

    case 'tagboard':
      sqlite('cards')
        .select('*')
        .where('card_no', req.body.card_no)
        .then((rows) => {
          var skipped = false;

          if (rows.length === 0) {
            // update new card table to allow easy registration of card
            knex('new_card')
              .select('*')
              .where('id', 1)
              .then((rows) => {
                if (rows.length === 0) {
                  knex('new_card')
                    .insert({ id: 1, code: req.body.card_no, hmi: res.locals.device.name })
                    .catch(console.log);
                }
                else {
                  knex('new_card')
                    .where('id', 1)
                    .update({ code: req.body.card_no, hmi: res.locals.device.name })
                    .catch(console.log);
                }
              })
              .catch(console.log);

            res.status(404).send('Card Not Found');
            return;
          }
          else if (!res.locals.device.zoneOne || !res.locals.device.zoneTwo) {
            // no zones assigned to this HMI
            res.status(404).send('Tagboard Zones Are Not Configured');
            return;
          }
          else {
            var newZone = '';

            // check if card is tagged into either of the zones for this HMI
            if (rows[0].zone == res.locals.device.zoneOne) {
              // flip zone to the first zone - this is also the default zone
              newZone = res.locals.device.zoneTwo;
              newZoneName = res.locals.device.zoneTwoName;
              newZoneColour = res.locals.device.zoneTwoColour;
            }
            else if (rows[0].zone == res.locals.device.zoneTwo) {
              // flip zone to the second zone
              newZone = res.locals.device.zoneOne;
              newZoneName = res.locals.device.zoneOneName;
              newZoneColour = res.locals.device.zoneOneColour;
            }
            else {
              // not tagged into either so tag into default and flag alert
              skipped = true;
              newZone = res.locals.device.zoneOne;
              newZoneName = res.locals.device.zoneOneName;
              newZoneColour = res.locals.device.zoneOneColour;
            }

            //check if newzone is full
            if (newZone == res.locals.device.zoneOne && (res.locals.device.zoneOneSize ? res.locals.zoneCounts.one >= res.locals.device.zoneOneSize : false)) {
              // zone one is full
              res.status(401).send('Zone Entry Failed\n   ' + res.locals.device.zoneOneName + ' Is At Capacity');
              return;
            }
            else if (newZone == res.locals.device.zoneTwo && (res.locals.device.zoneTwoSize ? res.locals.zoneCounts.two >= res.locals.device.zoneTwoSize : false)) {
              // zone two is full
              res.status(401).send('Zone Entry Failed\n   ' + res.locals.device.zoneTwoName + ' Is At Capacity');
              return;
            }
            else {
              // update card zone
              sqlite ('cards')
                .where('card_no', req.body.card_no)
                .update({ zone: newZone, 
                          zone_name: newZoneName,
                          asset_code: req.body.device ? req.body.device : null,
                          chamber: null,
                          chamber_name: null,
                          timestamp: sqlite.fn.now() })
                .then(() => { console.log('Cards Updated for Tag'); })
                .catch((err) => { res.status(500).send('Database Error'); console.log(err); return; });

              // Add to cache
              sqlite('tag_cache')
                .insert({ card_no: req.body.card_no, 
                          new_zone: newZone, 
                          new_zone_name: newZoneName,
                          new_zone_colour: newZoneColour,
                          old_zone: rows[0].zone,
                          old_zone_name: rows[0].zone_name,
                          is_skipped: skipped,
                          name: rows[0].name,
                          device: req.body.device ? req.body.device : null,
                          chamber: null,
                          timestamp: sqlite.fn.now() })
                .then(() => { console.log('Tag Request Cached'); })
                .catch((err) => { res.status(500).send('Database Error'); console.log(err); return; });

              res.status(200).send('Zone Changed');
            }
          }
        })
        .catch((err) => { res.status(500).send('Database Error'); console.log(err); return; });
      break;

    case 'chamber':
      sqlite('cards')
        .select('*')
        .where('card_no', req.body.card_no)
        .then((rows) => {
          if (rows.length === 0) {
            // update new card table to allow easy registration of card
            knex('new_card')
              .select('*')
              .where('id', 1)
              .then((rows) => {
                if (rows.length === 0) {
                  knex('new_card')
                    .insert({ id: 1, code: req.body.card_no, hmi: res.locals.device.name })
                    .catch(console.log);
                }
                else {
                  knex('new_card')
                    .where('id', 1)
                    .update({ code: req.body.card_no, hmi: res.locals.device.name })
                    .catch(console.log);
                }
              })
              .catch(console.log);

            res.status(404).send('Card Not Found');
            return;
          }
          else if (!res.locals.device.zoneOne || !res.locals.device.chamber) {
            // no zones assigned to this HMI
            res.status(404).send('Chamber Not Configured');
            return;
          }
          else {
            // update card zone
            sqlite ('cards')
              .where('card_no', req.body.card_no)
              .update({ zone: res.locals.device.zoneOne, 
                        zone_name: res.locals.device.zoneOneName,
                        asset_code: req.body.device ? req.body.device : null,
                        chamber: res.locals.device.chamber,
                        chamber_name: res.locals.device.chamberName,
                        timestamp: sqlite.fn.now() })
              .then(() => { console.log('Card Updated for Chamber Change'); })
              .catch((err) => { res.status(500).send('Database Error'); console.log(err); return; });

            // Add to cache
            sqlite('tag_cache')
              .insert({ card_no: req.body.card_no, 
                        new_zone: newZone, 
                        new_zone_name: newZoneName,
                        new_zone_colour: newZoneColour,
                        old_zone: rows[0].zone,
                        old_zone_name: rows[0].zone_name,
                        is_skipped: skipped,
                        name: rows[0].name,
                        device: req.body.device ? req.body.device : null,
                        chamber: req.device.chamber,
                        timestamp: sqlite.fn.now() })
              .then(() => { console.log('Chamber Changed Request Cached'); })
              .catch((err) => { res.status(500).send('Database Error'); console.log(err); return; });

            res.status(200).send('Chamber Changed');
          }
        });
      break;

    default:
      res.status(404).send('Tagboard Type Not Found');
      break;
  }
});

module.exports = router;