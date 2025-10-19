var sqlite = require('./database-cache');
var knex = require('./database');
var timeTracking = require('./routes/time-tracking');

function cacheActions(hmi_id) {

  console.log('Caching actions ' + hmi_id);

  updateTags(hmi_id);

  setTimeout(() => {
    cacheCards();
    cacheZones();
    cacheSubProjectTypes();
    cacheParams();
    cacheHmi(hmi_id);
    timeTracking.syncTimeTrackingToMySQL();
  }, 1000);

}

// save current data from the sentinel database to the sqlite local database
function cacheCards() {

  knex('cards AS c')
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

      sqlite('cards').del()
        .catch(console.log);

      for (i in rows) {
        sqlite('cards')
          .insert({
            card_no: rows[i].code,
            name: rows[i].name,
            timestamp: rows[i].timestamp,
            name: rows[i].name,
            job: rows[i].job,
            chamber: rows[i].chamber,
            chamber_name: rows[i].chamber_name,
            zone: rows[i].tag_zone,
          })
          .catch((err) => {
            console.log('Card not cached' + err);
          });
      }

    })
    .then(() => {
      console.log('Cards cached');
    })
    .catch((err) => {
      console.log(err);
    });
}

function cacheZones() {

  knex('zones')
    .select('*')
    .then((rows) => {

      sqlite('zones').del()
        .catch(console.log);

      for (i in rows) {
        sqlite('zones')
          .insert({
            id: rows[i].id,
            name: rows[i].name,
            type: rows[i].type,
            colour: rows[i].colour,
            size: rows[i].size,
            project_type: rows[i].project_type,
          })
          .catch((err) => {
            console.log('Zones not cached' + err);
          });
      }
    })
    .then(() => {
      console.log('Zones cached');
    })
    .catch((err) => {
      console.log(err);
    });
}

function cacheParams() {

  knex('params')
    .select('*')
    .then((rows) => {

      sqlite('params').del()
        .catch(console.log);

      for (i in rows) {
        sqlite('params')
          .insert({
            key: rows[i].key,
            value: rows[i].value,
          })
          .catch((err) => {
            console.log('Params not cached' + err);
          });
      }

    })
    .then(() => {
      console.log('Params cached');
    })
    .catch((err) => {
      console.log(err);
    });
}

function cacheHmi(hmi_id) {

  console.log(hmi_id);

  knex('hmis AS hmis')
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

      sqlite('hmis').del()
        .catch(console.log);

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
          .catch((err) => {
            console.log('HMI not cached' + err);
          });

      }
      else {

        sqlite('hmis')
          .insert({
            id: hmi_id,
            name: rows[0].name,
            type: rows[0].type,
            splash: rows[0].splash,
            scroll: rows[0].scroll,
            zoneOne: rows[0].zoneOne,
            zoneTwo: rows[0].zoneTwo,
            chamber: rows[0].chamber,
            zoneOneName: rows[0].zoneOneName,
            zoneTwoName: rows[0].zoneTwoName,
            zoneOneColour: rows[0].zoneOneColour,
            zoneTwoColour: rows[0].zoneTwoColour,
            zoneOneSize: rows[0].zoneOneSize,
            zoneTwoSize: rows[0].zoneTwoSize,
            chamberName: rows[0].chamberName,
            modified: rows[0].modified,
          })
          .then(() => {
            console.log('HMI cached');
          })
          .catch((err) => {
            console.log('HMI not cached' + err);
          });
      }

    })
    .catch((err) => {
      console.log(err);
    });
}

// check for sentinel DB connection, if connected then copy cached tags to sentinel DB
function updateTags(hmi_id) {
  // check for sentinel DB connection
  knex.raw("SELECT 1")
    .then(() => {
      console.log('Sentinel DB connected');

      knex('hmis')
        .select('*')
        .where('id', hmi_id)
        .then((rows) => {
          if (rows.length == 0) {
            knex('hmis')
              .insert({
                id: hmi_id,
                name: 'HMI ' + hmi_id,
                modified: knex.fn.now(),
              })
              .then(() => {
                console.log('HMI ID updated');
              })
              .catch(console.log);
          }
          else {
            knex('hmis')
              .where('id', hmi_id)
              .update({
                name: 'HMI ' + hmi_id,
                modified: knex.fn.now(),
              })
              .then(() => {
                console.log('HMI ID updated');
              })
              .catch(console.log);
          }
        })
        .catch(console.log);


      // copy cached tags to sentinel DB from oldest to newest
      sqlite('tag_cache')
        .select('*')
        .orderBy('timestamp', 'asc')
        .then((rows) => {
          rows.forEach((row) => {

            // check if tag has been otherwise modified
            knex('cards')
              .select('*')
              .where('code', row.card_no)
              .then((card) => {

                console.log('Checking tag ' + row.card_no);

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

                //if (card[0].timestamp < row.timestamp || card[0].timestamp === null) {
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

                console.log('sending tag to server database');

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
                //  }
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
        .catch((err) => {
          console.log('Tags not copied ' + err);
        });

    })
    .catch(() => {
      console.log('Sentinel DB not connected');
    });
}

function cacheSubProjectTypes() {
  console.log('Caching sub project types from sentinel DB');
  knex('sub_project_types')
    .select('*')
    .then((rows) => {
      sqlite('sub_project_types').del()
        .catch(console.log);
      for (i in rows) {
        sqlite('sub_project_types')
          .insert({
            id: rows[i].id,
            project_type: rows[i].project_type,
            sub_project: rows[i].sub_project,
          })
          .catch((err) => {
            console.log('Sub project types not cached' + err);
          });
      }
    })
    .then(() => {
      console.log('Sub project types cached');
    })
    .catch((err) => {
      console.log('Error caching sub project types' + err);
    });
}

module.exports = { cacheActions: cacheActions };