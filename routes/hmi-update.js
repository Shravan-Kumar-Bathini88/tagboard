var express = require('express');
var router = express.Router();
var sqlite = require('../database-cache');
var knex = require('../database');
var timeTrackingRouter = require('./time-tracking');

// display hmi screen
router.get('/hmi', function (req, res, next) {
  res.render('hmi');
});

// get available zones for dropdown
router.get('/zones', function (req, res, next) {
  sqlite('zones')
    .select('id', 'name', 'colour', 'project_type') 
    .orderBy('name', 'asc')
    .then((zones) => {
      res.json({ zones: zones });
    })
    .catch((err) => {
      console.log('Error fetching zones:', err);
      res.status(500).json({ error: 'Database Error' });
    });
});

// get current card status (zone information)
router.get('/card-status/:card_no', function (req, res, next) {
  console.log('Fetching card status for:', req.params.card_no);

  //Join the cards table with the zones table to get the zone name
  sqlite('cards AS c')
    .select('c.zone', 'z.name AS zone_name')
    .leftJoin('zones AS z', 'c.zone', 'z.id')
    .where('c.card_no', req.params.card_no)
    .first()
    .then((card) => {
      console.log('Card data:', card);
      if (card) {
        res.json({ 
          zone: card.zone, 
          zone_name: card.zone_name || 'Unknown Zone'
        });
      } else {
        res.json({ zone: null, zone_name: null });
      }
    })
    .catch((err) => {
      console.log('Error fetching card status:', err);
      res.status(500).json({ error: 'Database Error' });
    });
});

// tag card on - changing zone instead of tag on/off
router.post('/tag_on', function (req, res) {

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
          else if (!res.locals.device.zoneOne && !res.locals.device.zoneTwo && !req.body.selected_zone) {
            // no zones assigned to this HMI and no zone selected from frontend
            res.status(404).send('Tagboard Zones Are Not Configured');
            return;
          }
          else {
            var newZone = '';
            var newZoneName = '';
            var newZoneColour = '';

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
              // Check if a specific zone was selected from frontend
              if (req.body.selected_zone) {
                // Use the selected zone instead of auto-flipping
                const selectedZone = req.body.selected_zone;
                let selectedZoneName = req.body.zone_name || 'Unknown Zone';
                let selectedZoneColour = '#007bff'; // Default blue
                
                // Get zone details from database if available
                sqlite('zones')
                  .select('name', 'colour')
                  .where('id', selectedZone)
                  .first()
                  .then((zoneInfo) => {
                    if (zoneInfo) {
                      selectedZoneName = zoneInfo.name;
                      selectedZoneColour = zoneInfo.colour || '#007bff';
                    }
                    
                    // Check zone capacity (only for configured device zones if they exist)
                    let zoneCapacityCheck = false;
                    if (res.locals.device.zoneOne && selectedZone === res.locals.device.zoneOne && (res.locals.device.zoneOneSize ? res.locals.device.zoneCounts.one >= res.locals.device.zoneOneSize : false)) {
                      zoneCapacityCheck = true;
                      res.status(401).send('Zone Entry Failed\n   ' + res.locals.device.zoneOneName + ' Is At Capacity');
                      return;
                    } else if (res.locals.device.zoneTwo && selectedZone === res.locals.device.zoneTwo && (res.locals.device.zoneTwoSize ? res.locals.zoneCounts.two >= res.locals.device.zoneTwoSize : false)) {
                      zoneCapacityCheck = true;
                      res.status(401).send('Zone Entry Failed\n   ' + res.locals.device.zoneTwoName + ' Is At Capacity');
                      return;
                    }
                    
                    if (!zoneCapacityCheck) {
                      // Update card zone to selected zone
                      sqlite ('cards')
                        .where('card_no', req.body.card_no)
                        .update({ zone: selectedZone, 
                                  zone_name: selectedZoneName,
                                  asset_code: req.body.device ? req.body.device : null,
                                  chamber: null,
                                  chamber_name: null,
                                  timestamp: sqlite.fn.now() })
                        .then(() => { 
                          console.log('Cards Updated for Tag to Selected Zone');
                          
                          //Start time tracking session
                          timeTrackingRouter.startTimeTrackingSession(
                            req.body.card_no, 
                            selectedZone, 
                            selectedZoneName,
                            res.locals.device.name,
                            req.body.sub_project,
                            req.body.project_type
                          );
                        })
                        .catch((err) => { 
                          res.status(500).send('Database Error');
                          console.log(err); 
                          return; 
                        });

                      // Add to cache
                      sqlite('tag_cache')
                        .insert({ card_no: req.body.card_no, 
                                  new_zone: selectedZone, 
                                  new_zone_name: selectedZoneName,
                                  new_zone_colour: selectedZoneColour,
                                  old_zone: rows[0].zone,
                                  old_zone_name: rows[0].zone_name,
                                  is_skipped: false,
                                  name: rows[0].name,
                                  device: req.body.device ? req.body.device : null,
                                  chamber: null,
                                  timestamp: sqlite.fn.now() })
                        .then(() => { console.log('Tag Request Cached for Selected Zone'); })
                        .catch((err) => { res.status(500).send('Database Error'); console.log(err); return; });

                      res.status(200).send('Zone Changed to Selected Zone');
                    }
                  })
                  .catch((err) => {
                    console.log('Error fetching zone info:', err);
                    // Continue with provided zone name if database lookup fails
                    
                    // Update card zone to selected zone
                    sqlite ('cards')
                      .where('card_no', req.body.card_no)
                      .update({ zone: selectedZone, 
                                zone_name: selectedZoneName,
                                asset_code: req.body.device ? req.body.device : null,
                                chamber: null,
                                chamber_name: null,
                                timestamp: sqlite.fn.now() })
                      .then(() => { 
                        console.log('Cards Updated for Tag to Selected Zone');
                        
                        //Start time tracking session
                        timeTrackingRouter.startTimeTrackingSession(
                          req.body.card_no, 
                          selectedZone, 
                          selectedZoneName,
                          res.locals.device.name,
                          req.body.sub_project,
                          req.body.project_type
                        );
                      })
                      .catch((err) => { 
                        res.status(500).send('Database Error'); 
                        console.log(err); 
                        return; 
                      });

                    // Add to cache
                    sqlite('tag_cache')
                      .insert({ card_no: req.body.card_no, 
                                new_zone: selectedZone, 
                                new_zone_name: selectedZoneName,
                                new_zone_colour: selectedZoneColour,
                                old_zone: rows[0].zone,
                                old_zone_name: rows[0].zone_name,
                                is_skipped: false,
                                name: rows[0].name,
                                device: req.body.device ? req.body.device : null,
                                chamber: null,
                                timestamp: sqlite.fn.now() })
                      .then(() => { console.log('Tag Request Cached for Selected Zone'); })
                      .catch((err) => { res.status(500).send('Database Error'); console.log(err); return; });

                    res.status(200).send('Zone Changed to Selected Zone');
                  });
              } else if (res.locals.device.zoneOne && res.locals.device.zoneTwo) {
                // Fallback to original auto-flip logic if no zone selected
                // update card zone
                sqlite ('cards')
                  .where('card_no', req.body.card_no)
                  .update({ zone: newZone, 
                            zone_name: newZoneName,
                            asset_code: req.body.device ? req.body.device : null,
                            chamber: null,
                            chamber_name: null,
                            timestamp: sqlite.fn.now() })
                  .then(() => { 
                    console.log('Cards Updated for Tag');
                    
                    //Start time tracking session
                    timeTrackingRouter.startTimeTrackingSession(
                      req.body.card_no, 
                      newZone, 
                      newZoneName,
                      res.locals.device.name,
                      req.body.sub_project,
                      req.body.project_type
                    );
                  })
                  .catch((err) => { 
                    res.status(500).send('Database Error'); 
                    console.log(err); 
                    return; 
                  });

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
              .then(() => { 
                console.log('Card Updated for Chamber Change');
                
                //Start time tracking session
                timeTrackingRouter.startTimeTrackingSession(
                  req.body.card_no, 
                  res.locals.device.zoneOne, 
                  res.locals.device.zoneOneName,
                  res.locals.device.name,
                  req.body.sub_project,
                  req.body.project_type
                );
              })
              .catch((err) => { 
                res.status(500).send('Database Error'); 
                console.log(err); 
                return; 
              });

            // Add to cache
            sqlite('tag_cache')
              .insert({ card_no: req.body.card_no, 
                        new_zone: res.locals.device.zoneOne, 
                        new_zone_name: res.locals.device.zoneOneName,
                        new_zone_colour: res.locals.device.zoneOneColour,
                        old_zone: rows[0].zone,
                        old_zone_name: rows[0].zone_name,
                        is_skipped: false,
                        name: rows[0].name,
                        device: req.body.device ? req.body.device : null,
                        chamber: res.locals.device.chamber,
                        timestamp: sqlite.fn.now() })
              .then(() => { console.log('Chamber Changed Request Cached'); })
              .catch((err) => { res.status(500).send('Database Error'); console.log(err); return; });

            res.status(200).send('Chamber Changed');
          }
        });
      break;

    case 'admin':
      console.log('Admin Tag');

      // update new card table to allow easy registration of card
      knex('new_card')
        .select('*')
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

      res.status(200).send('Card Not Found');
      break;

    default:
      res.status(404).send('Tagboard Type Not Found');
      break;
  }
});

// tag card off - remove from zone
router.post('/tag_off', function (req, res) {
  console.log('Tag off request received:', req.body);
  
  sqlite('cards AS c')
    .select('c.*', 'z.name AS zone_name' )
    .leftJoin('zones AS z', 'c.zone', 'z.id')
    .where('c.card_no', req.body.card_no)
    .first()
    .then((card) => {
      console.log('Card data found:', card);
      
      if (!card) {
        res.status(404).send('Card Not Found');
        return;
      }
      
      if (!card.zone || card.zone === '') {
        res.status(400).send('Card is not tagged into any zone');
        return;
      }

      //End time tracking session before updating card
      timeTrackingRouter.endTimeTrackingSession(card.card_no, card.zone)
        .then(() => {
          // Update card to remove zone assignment
          sqlite('cards')
            .where('card_no', req.body.card_no)
            .update({ 
              zone: null, 
              zone_name: null,
              asset_code: null,
              chamber: null,
              chamber_name: null,
              timestamp: sqlite.fn.now() 
            })
            .then(() => { 
              console.log('Card tagged off from zone successfully'); 
              
              // Add to cache for tracking
              sqlite('tag_cache')
                .insert({ 
                  card_no: req.body.card_no, 
                  new_zone: null, 
                  new_zone_name: null,
                  new_zone_colour: null,
                  old_zone: card.zone,
                  old_zone_name: card.zone_name || 'Unknown Zone',
                  is_skipped: false,
                  name: card.name,
                  device: req.body.device ? req.body.device : null,
                  chamber: null,
                  timestamp: sqlite.fn.now() 
                })
                .then(() => { console.log('Tag Off Request Cached'); })
                .catch((err) => { console.log('Error caching tag off:', err); });
                
              res.status(200).send('Tagged Off Successfully');
            })
            .catch((err) => { 
              res.status(500).send('Database Error'); 
              console.log(err); 
              return; 
            });
        })
        .catch((err) => { 
          res.status(500).send('Database Error'); 
          console.log(err); 
          return; 
        });
    })
    .catch((err) => { 
      res.status(500).send('Database Error'); 
      console.log(err); 
      return; 
    });
});

//Add new route to get card time information
router.get('/card-time/:card_no', function(req, res, next) {
  timeTrackingRouter.getCardAccumulatedTime(req.params.card_no)
  .then((zoneTimes) => {
    //Format the time for display
    Object.keys(zoneTimes).forEach(zoneId => {
      zoneTimes[zoneId].formatted_time = timeTrackingRouter.formatTimeDuration(zoneTimes[zoneId].accumulated_time);
    });
    res.json({ card_no: req.params.card_no, zone_times: zoneTimes });
  })
  .catch((err) => {
    console.error('Error getting card accumulated time:', err);
    res.status(500).json({ error: 'Error getting card accumulated time' });
  });
});


//route to get the project type for a zone
router.get('/zone-project-type/:zone_id', function (req, res, next) {
  sqlite('zones')
    .select('project_type')
    .where('id', req.params.zone_id)
    .first()
    .then((zone) => {
      if (zone && zone.project_type) {
        res.json({ success: true, project_type: zone.project_type });
      }
      else {
        res.json({ success: false, project_type: null });
      }
    })
    .catch((err) => {
      console.log('Error fetching zone project type:', err);
      res.status(500).json({ error: 'Database Error' });
    });
});


//route to get the sub project types from local sqlite database
router.get('/subproject-types/:project_type', function(req, res, next) {
  sqlite('sub_project_types')
    .select('sub_project')
    .where('project_type', req.params.project_type)
    .orderBy('sub_project', 'asc')
    .then((results) => {
      res.json({ success: true, sub_project_types: results });
    })
    .catch((err) => {
      console.log('Error getting sub project types:', err);
      res.status(500).json({ error: 'Database Error' });
    });
  });


module.exports = router;