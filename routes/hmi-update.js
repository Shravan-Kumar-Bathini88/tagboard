var express = require('express');
var router = express.Router();
var knex = require('../database');

// display hmi screen
router.get('/hmi', function(req, res, next) {
    res.render('hmi');
});

// tag card on - changing zone instead of tag on/off
router.post('/tag_on', function(req, res){
  switch(res.locals.device.type) {
    
    case 'tagboard':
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
            // update new card table to allow easy registration of card
            knex('new_card')
              .select('*')
              .where('id', 1)
              .then((rows) => {
                if(rows.length === 0){
                  knex('new_card')
                    .insert({ id: 1, code: req.body.card_no, hmi: res.locals.device.name })
                    .catch(console.log);
                }
                else{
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
          else if(!res.locals.device.zoneOne || !res.locals.device.zoneTwo){
            // no zones assigned to this HMI
            res.status(404).send('Tagboard Zones Are Not Configured');
            return;
          }
          else{
            var newZone = '';

            // check if card is tagged into either of the zones for this HMI
            if(rows[0].tag_in == res.locals.device.zoneOne){
              // flip zone to the first zone - this is also the default zone
              newZone = res.locals.device.zoneTwo;
              newZoneName = res.locals.device.zoneTwoName;
              newZoneColour = res.locals.device.zoneTwoColour;
            }
            else if(rows[0].tag_in == res.locals.device.zoneTwo){
              // flip zone to the second zone
              newZone = res.locals.device.zoneOne;
              newZoneName = res.locals.device.zoneOneName;
              newZoneColour = res.locals.device.zoneOneColour;
            }
            else{
              // not tagged into either so tag into default and flag alert
              skipped = true;
              newZone = res.locals.device.zoneOne;
              newZoneName = res.locals.device.zoneOneName;
              newZoneColour = res.locals.device.zoneOneColour;
            }

            //check if newzone is full
            if(newZone == res.locals.device.zoneOne && (res.locals.device.zoneOneSize ? res.locals.zoneCounts.one >= res.locals.device.zoneOneSize : false)) {
              // zone one is full
              res.status(401).send('Zone Entry Failed\n   ' + res.locals.device.zoneOneName + ' Is At Capacity');
              return;
            }
            else if(newZone == res.locals.device.zoneTwo && (res.locals.device.zoneTwoSize ? res.locals.zoneCounts.two >= res.locals.device.zoneTwoSize : false)) {
              // zone two is full
              res.status(401).send('Zone Entry Failed\n   ' + res.locals.device.zoneTwoName + ' Is At Capacity');
              return;
            }
            else {
              if(skipped) {
                knex('alerts')
                  .select('*')
                  .where('code', 'TAG ' + rows[0].id)
                  .then((rows) => {
                    if(rows.length === 0){
                      // insert alert
                      knex('alerts')
                        .insert({ code: 'TAG ' + rows[0].id, 
                                  label: 'TAG: ' + rows[0].name + ' skipped from ' + (rows[0].zone_name ? rows[0].zone_name : 'None') + ' to ' + res.locals.device.zoneOneName, 
                                  state: 0, modified: knex.fn.now() 
                                })
                        .then(() => {
                          console.log('Alert added');
                        })
                        .catch(console.log);
                    }
                    else {
                      // update alert
                      knex('alerts')
                        .where('code', 'TAG ' + rows[0].id)
                        .update({ label: 'TAG: ' + rows[0].name + ' skipped from ' + (rows[0].zone_name ? rows[0].zone_name : 'None') + ' to ' + res.locals.device.zoneOneName, 
                                  state: 0, modified: knex.fn.now() 
                                })
                        .then(() => {
                          console.log('Alert updated');
                        })
                        .catch(console.log);
                    }
                  })
                  .catch(console.log);
              }

              // only update assigned asset if entered
              if(req.body.device) {
                // clearthe device from any other cards
                knex('cards')
                .where('asset_code', req.body.device)
                .update({
                  asset_code: null,
                })
                .then(() => {
                  // update card with new zone
                  knex('cards')
                  .where('code', req.body.card_no)
                  .update({
                    zone: newZone,
                    chamber: null,
                    asset_code: req.body.device,
                    timestamp: knex.fn.now(),
                  })
                  .then(() => {
                    // update card history
                    knex('card_history')
                      .insert({
                        name: rows[0].name,
                        zone: newZoneName,
                        chamber: null,
                        colour: newZoneColour,
                        device_code: req.body.device,
                        timestamp: knex.fn.now(),
                      })
                      .then(() => {
                        res.status(200).send('Tag Success');
                        return;
                      })
                      .catch(console.log);
                  })
                  .catch(console.log);
                })
                .catch((err) => { res.status(500).send('Unknown Asset Code'); console.log(err); return; });
              }
              else {
                // update card with new zone
                knex('cards')
                .where('code', req.body.card_no)
                .update({
                  zone: newZone,
                  chamber: null,
                  timestamp: knex.fn.now(),
                })
                .then(() => {
                  // update card history
                  knex('card_history')
                    .insert({
                      name: rows[0].name,
                      zone: newZoneName,
                      chamber: null,
                      colour: newZoneColour,
                      timestamp: knex.fn.now(),
                    })
                    .then(() => {
                      res.status(200).send('Tag Success');
                      return;
                    })
                    .catch(console.log);
                })
                .catch((err) => { res.status(500).send('Database Error'); console.log(err); return; });
              }

            }
          }
        })
        .catch((err) => { res.status(500).send('Database Error'); console.log(err); return; });
        break;

      case 'chamber':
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
            if(rows.length === 0){
              // update new card table to allow easy registration of card
              knex('new_card')
                .select('*')
                .where('id', 1)
                .then((rows) => {
                  if(rows.length === 0){
                    knex('new_card')
                      .insert({ id: 1, code: req.body.card_no, hmi: res.locals.device.name })
                      .catch(console.log);
                  }
                  else{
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
            else if(!res.locals.device.zoneOne || !res.locals.device.chamber){
              // no zones assigned to this HMI
              res.status(404).send('Chamber Not Configured');
              return;
            }
            else{
              var newChamber = res.locals.device.chamber;
              var newZone = res.locals.device.zoneOne;
              var newZoneName = res.locals.device.zoneOneName;
              var newZoneColour = res.locals.device.zoneOneColour;
              
              // skip to current zone and tag into chamber
              if(rows[0].tag_in != res.locals.device.zoneOne) {
                knex('alerts')
                  .select('*')
                  .where('code', 'TAG ' + rows[0].id)
                  .then((rows) => {
                    if(rows.length === 0){
                      // insert alert
                      knex('alerts')
                        .insert({ code: 'TAG ' + rows[0].id, 
                                  label: 'TAG: ' + rows[0].name + ' skipped from ' + (rows[0].zone_name ? rows[0].zone_name : 'None') + ' to ' + res.locals.device.zoneOneName, 
                                  state: 0, modified: knex.fn.now() 
                                })
                        .then(() => {
                          console.log('Alert added');
                        })
                        .catch(console.log);
                    }
                    else {
                      
                      // update alert
                      knex('alerts')
                        .where('code', 'TAG ' + rows[0].id)
                        .update({ label: 'TAG: ' + rows[0].name + ' skipped from ' + (rows[0].zone_name ? rows[0].zone_name : 'None') + ' to ' + res.locals.device.zoneOneName, 
                                  state: 0, modified: knex.fn.now() 
                                })
                        .then(() => {
                          console.log('Alert updated');
                        })
                        .catch(console.log);
                    }
                  })
                  .catch(console.log);
              }

              // update card with new chamber
              knex('cards')
              .where('code', req.body.card_no)
              .update({
                zone: newZone,
                chamber: newChamber,
                timestamp: knex.fn.now(),
              })
              .then(() => {
                // update card history
                knex('card_history')
                  .insert({
                    name: rows[0].name,
                    zone: newZoneName,
                    chamber: newChamber,
                    colour: newZoneColour,
                    timestamp: knex.fn.now(),
                  })
                  .then(() => {
                    res.status(200).send('Tag Success');
                    return;
                  })
                  .catch(console.log);
              })
              .catch((err) => { res.status(500).send('Unknown Chamber'); console.log(err); return; });
        
            }
          });
        break;

      default:
        res.status(404).send('Tagboard Type Not Found');
        break;
  }
});

module.exports = router;