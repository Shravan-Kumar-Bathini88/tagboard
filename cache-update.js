var sqlite = require('../cache-database');
var knex = require('../database');

setInterval(cacheCards, 10000);
setInterval(cacheZones, 10000);
setInterval(cacheParams, 10000);
setInterval(cacheHmi, 10000);
setInterval(updateTags, 10000);

// save current data from the sentinel database to the sqlite local database
function cacheCards() {

  database('cards AS c')
    .select([
      'c.code AS code',
      'c.zone AS tag_zone',
      'c.timestamp AS timestamp',
      'p.id AS person',
      'p.name AS name',
      'p.job AS job',
      'ch.id AS chamber',
      'ch.name AS chamber_name',
      'ch.zone AS zone',
    ])
    .orderBy('c.timestamp', 'desc')
    .innerJoin('people AS p', 'c.person', 'p.id')
    .leftJoin('chambers AS ch', 'c.chamber', 'ch.id')
    .then((rows) => {

      sqlite('cards').truncate();

      for(row in rows) {
        sqlite('cards')
          .insert({
            card_no: row.code,
            name: row.name,
            timestamp: row.timestamp,
            name: row.name,
            job: row.job,
            chamber: row.chamber,
            chamber_name: row.chamber_name,
            zone: row.tag_zone,
          })
          .then(() => {
            console.log('Card cached');
          })
          .catch(() => {
            console.log('Card not cached');
          });
      }

    })
    .catch((err) => {
      console.log(err);
    });
}

function cacheZones() {

  database('zones')
    .select('*')
    .then((rows) => {

      sqlite('zones').truncate();

      for(row in rows) {
        sqlite('zones')
          .insert({
            id: row.id,
            name: row.name,
            type: row.type,
            colour: row.colour,
            size: row.size,
          })
          .then(() => {
            console.log('Zones cached');
          })
          .catch(() => {
            console.log('Zones not cached');
          });
      }

    })
    .catch((err) => {
      console.log(err);
    });
}

function cacheParams() {

  database('params')
    .select('*')
    .then((rows) => {

      sqlite('params').truncate();

      for(row in rows) {
        sqlite('params')
          .insert({
            key: row.key,
            value: row.value,
          })
          .then(() => {
            console.log('Params cached');
          })
          .catch(() => {
            console.log('Params not cached');
          });
      }

    })
    .catch((err) => {
      console.log(err);
    });
}

function cacheHmi(hmi_id) {

  knex('hmis')
    .select([
      'hmis.*',
      'z1.name as zoneOneName',
      'z2.name as zoneTwoName',
      'z1.colour as zoneOneColour',
      'z2.colour as zoneTwoColour',
      'z1.size as zoneOneSize',
      'z2.size as zoneTwoSize',
      'ch.name AS chamberName',
    ])
    .leftJoin('zones as z1', 'hmis.zoneOne', 'z1.id')
    .leftJoin('zones as z2', 'hmis.zoneTwo', 'z2.id')
    .leftJoin('chambers as ch', 'hmis.chamber', 'ch.id')
    .where('hmis.id', hmi_id)
    .then((rows) => {

      sqlite('hmis').truncate();

      // grab hmi info or use inserted info
      if (rows.length == 0) {

        sqlite('hmis')
          .insert({
            id: hmi_id,
            name: 'HMI ' + hmi_id,
          })
          .then(() => {
            console.log('HMI cached');
          })
          .catch(() => {
            console.log('HMI not cached');
          });

      }
      else {

        sqlite('hmis')
          .insert({
            id: hmi_id,
            name: rows[0].name,
            splash: rows[0].splash,
            scroll: rows[0].scroll,
            zoneOne: rows[0].zoneOne,
            zoneTwo: rows[0].zoneTwo,
            modified: rows[0].modified,
            chamber: rows[0].chamber,
            zoneOneName: rows[0].zoneOneName,
            zoneTwoName: rows[0].zoneTwoName,
            zoneOneColour: rows[0].zoneOneColour,
            zoneTwoColour: rows[0].zoneTwoColour,
            zoneOneSize: rows[0].zoneOneSize,
            zoneTwoSize: rows[0].zoneTwoSize,
            chamberName: rows[0].chamberName,
          })
          .then(() => {
            console.log('HMI cached');
          })
          .catch(() => {
            console.log('HMI not cached');
          });
      }

    })
    .catch((err) => {
      console.log(err);
    });
}

// check for sentinel DB connection, if connected then copy cached tags to sentinel DB
function updateTags() {
  // check for sentinel DB connection
  knex.raw("SELECT 1")
    .then(() => {
      console.log('Sentinel DB connected');


      // copy cached tags to sentinel DB from oldest to newest
      sqlite('tag_cache')
        .select('*')
        .orderBy('created', 'asc')
        .then((rows) => {
          forEach(rows, (row) => {

            // check if tag has been otherwise modified
            knex('cards')
                .select('*')
                .where('code', row.card_no)
                .then((card) => {

                    // always update history regardless of tag being skipped
                    knex('card_history')
                    .insert({
                        name: row.name,
                        zone: row.new_zone_name,
                        chamber: row.chamber ? row.chamber : null,
                        colour: row.new_zone_colour,
                        device_code: row.device ? row.device : null,
                        timestamp: row.timestamp,
                    })
                    .catch(console.log);

                    if (card[0].timestamp < row.timestamp) {
                        // only update the card if the cached tag is newer than the server registered tag
                        if (row.is_skipped) {
                            knex('alerts')
                              .select('*')
                              .where('code', 'TAG ' + row.card_no)
                              .then((alerts) => {
                                if (alerts.length === 0) {
                                  // insert alert
                                  knex('alerts')
                                    .insert({
                                      code: 'TAG ' + row.card_no,
                                      label: 'TAG: ' + row.name + ' skipped from ' + (row.old_zone ? row.old_zone : 'None') + ' to ' + row.new_zone,
                                      state: 0, modified: timestamp
                                    })
                                    .then(() => {
                                      console.log('Alert added');
                                    })
                                    .catch(console.log);
                                }
                                else {
                                  // update alert
                                  knex('alerts')
                                    .where('code', 'TAG ' + row.card_no)
                                    .update({
                                      label: 'TAG: ' + row.name + ' skipped from ' + (row.old_zone ? row.old_zone : 'None') + ' to ' + row.new_zone,
                                      state: 0, modified: timestamp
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
                        if (row.device) {
                            // clearthe device from any other cards
                            knex('cards')
                            .where('asset_code', row.device)
                            .update({
                                asset_code: null,
                            })
                            .then(() => {
                                // update card with new zone
                                knex('cards')
                                .where('code', row.card_no)
                                .update({
                                    zone: row.new_zone,
                                    chamber: row.chamber ? row.chamber : null,
                                    asset_code: row.device ? row.device : null,
                                    timestamp: row.timestamp,
                                })
                                .catch(console.log);
                            })
                            .catch(console.log);
                        }
                        else {
                            // update card with new zone
                            knex('cards')
                            .where('code', row.card_no)
                            .update({
                                zone: row.new_zone,
                                chamber: row.chamber ? row.chamber : null,
                                asset_code: row.device ? row.device : null,
                                timestamp: row.timestamp,
                            })
                            .catch(console.log);
                        }
                    }
                })
                .then(() => {
                    // remove cached tag
                    sqlite('tag_cache')
                    .where('id', row.id)
                    .del()
                    .catch(console.log);
                })
                .catch(console.log);
          });
        })
        .catch(() => {
          console.log('Tags not copied');
        });

    })
    .catch(() => {
      console.log('Sentinel DB not connected');
    });
}

module.exports = {};