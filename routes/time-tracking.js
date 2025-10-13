var express = require('express');
var router = express.Router();
var sqlite = require('../database-cache');
var knex = require('../database');

// Format datetime for MySQL compatibility
function formatDateTimeForMySQL(date) {
  if (typeof date === 'string') {
    date = new Date(date);
  }
  
  // Convert to MySQL DATETIME format: YYYY-MM-DD HH:MM:SS
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

// Start a new session when card is tagged into a zone
function startTimeTrackingSession(card_no, zone_id, zone_name, device_id, sub_project = null, project_type = null) {
    console.log(' Starting time tracking session for card:', card_no, 'in zone:', zone_name, 'zone_id:', zone_id);
    
    // First check if there's already an active session for this card in this zone
    return sqlite('zone_time_tracking')
        .select('*')
        .where({
            card_no: card_no,
            zone_id: zone_id,
            session_end: null
        })
        .first()
        .then((existingSession) => {
            if (existingSession) {
                console.log('Card', card_no, 'already has an active session in zone', zone_name, '- skipping new session creation');
                return existingSession; // Return existing session instead of creating duplicate
            }
            
            // No active session found, create a new one
            console.log('Creating new time tracking session for card:', card_no, 'in zone:', zone_name);
            return sqlite('zone_time_tracking')
                .insert({
                    card_no: card_no,
                    zone_id: zone_id,
                    zone_name: zone_name,
                    session_start: new Date().toISOString(),
                    session_end: null,
                    session_duration: null,
                    accumulated_time: 0,
                    device_id: device_id,
                    created_at: new Date().toISOString(),
                    synced_to_server: 0,
                    sub_project: sub_project,
                    project_type: project_type
                })
                .then((insertResult) => {
                    console.log('New time tracking session created for card:', card_no, 'in zone:', zone_name);
                    // Clean up any potential duplicates
                    cleanupDuplicateSessions(card_no, zone_id);
                    return insertResult;
                });
        })
        .catch((err) => {
            console.error('Error in startTimeTrackingSession:', err);
            throw err;
        });
}

function endTimeTrackingSession(card_no, zone_id, zone_name, device_id) {
    console.log('Ending time tracking session for card:', card_no, 'in zone:', zone_name, 'zone_id:', zone_id);
    
    return sqlite('zone_time_tracking')
        .select('*')
        .where({
            card_no: card_no,
            zone_id: zone_id,
            session_end: null  // Look for active sessions (not ended)
        })
        .orderBy('session_start', 'desc')
        .first()
        .then((session) => {
            if (!session) {
                console.log('No active time tracking session found for card:', card_no, 'in zone:', zone_name);
                return null;
            }

            console.log('Found active session to end:', session.id, 'for card:', card_no, 'in zone:', zone_name);
            
            const sessionEnd = new Date();
            const sessionStart = new Date(session.session_start);
            const sessionDuration = Math.floor((sessionEnd - sessionStart) / 1000);

            console.log('Session duration calculated:', sessionDuration, 'seconds');

            // Update the session
            return sqlite('zone_time_tracking')
                .where('id', session.id)
                .update({
                    session_end: sessionEnd.toISOString(),
                    session_duration: sessionDuration,
                    synced_to_server: 0
                })
                .then(() => {
                    console.log('Session ended successfully for card:', card_no, 'in zone:', zone_name);
                    // Update accumulated time
                    return updateAccumulatedTime(card_no, zone_id, sessionDuration);
                });
        })
        .catch((err) => {
            console.error('Error ending time tracking session:', err);
            throw err;
        });
}

// Update accumulated time for a card in a zone
function updateAccumulatedTime(card_no, zone_id, newSessionDuration) {
    console.log('Updating accumulated time for card:', card_no, 'in zone:', zone_id, 'new duration:', newSessionDuration);
    
    // Get ALL sessions for this card in this zone to calculate total accumulated time
    return sqlite('zone_time_tracking')
        .where({
            card_no: card_no,
            zone_id: zone_id
        })
        .select('session_duration')
        .then((sessions) => {
            // Sum up all session durations (including the new one)
            let totalAccumulatedTime = newSessionDuration; // Start with the new session duration
            
            sessions.forEach(session => {
                if (session.session_duration && session.session_duration > 0) {
                    totalAccumulatedTime += session.session_duration;
                }
            });
            
            console.log('Total accumulated time calculated:', totalAccumulatedTime, 'seconds for card:', card_no, 'in zone:', zone_id);
            
            // Update ALL sessions for this card in this zone with the new accumulated time
            return sqlite('zone_time_tracking')
                .where({
                    card_no: card_no,
                    zone_id: zone_id
                })
                .update({
                    accumulated_time: totalAccumulatedTime,
                    synced_to_server: 0
                })
                .then(() => {
                    console.log('Accumulated time updated for all sessions of card:', card_no, 'in zone:', zone_id, 'total time:', totalAccumulatedTime, 'seconds');
                });
        })
        .catch((err) => {
            console.error('Error updating accumulated time:', err);
        });
}

// Clean up duplicate sessions for a card in a zone
function cleanupDuplicateSessions(card_no, zone_id) {
    console.log('Cleaning up duplicate sessions for card:', card_no, 'in zone:', zone_id);
    
    return sqlite('zone_time_tracking')
        .select('*')
        .where({
            card_no: card_no,
            zone_id: zone_id,
            session_end: null
        })
        .orderBy('created_at', 'desc')
        .then((activeSessions) => {
            if (activeSessions.length <= 1) {
                console.log('No duplicate sessions found for card:', card_no, 'in zone:', zone_id);
                return;
            }
            
            // Keep the most recent session, end all others
            const sessionsToEnd = activeSessions.slice(1);
            console.log('Found', sessionsToEnd.length, 'duplicate sessions to end for card:', card_no, 'in zone:', zone_id);
            
            const now = new Date();
            const cleanupPromises = sessionsToEnd.map(session => {
                const sessionStart = new Date(session.session_start);
                const sessionDuration = Math.floor((now - sessionStart) / 1000);
                
                return sqlite('zone_time_tracking')
                    .where('id', session.id)
                    .update({
                        session_end: now.toISOString(),
                        session_duration: sessionDuration,
                        synced_to_server: 0
                    });
            });
            
            return Promise.all(cleanupPromises)
                .then(() => {
                    console.log('Cleaned up', sessionsToEnd.length, 'duplicate sessions for card:', card_no, 'in zone:', zone_id);
                });
        })
        .catch((err) => {
            console.error('Error cleaning up duplicate sessions:', err);
        });
}

// Get accumulated time for a card in a zone
function getCardAccumulatedTime(card_no) {
    return sqlite('zone_time_tracking')
        .select('zone_id', 'zone_name', 'accumulated_time')
        .where('card_no', card_no)
        .orderBy('created_at', 'desc')
        .then((results) => {
            const zoneTimes = {};
            results.forEach(session => {
                if (!zoneTimes[session.zone_id] || !zoneTimes[session.zone_id].accumulated_time) {
                    zoneTimes[session.zone_id] = {
                        zone_name: session.zone_name,
                        accumulated_time: session.accumulated_time || 0,
                    };
                }
            });
            return zoneTimes;
        })
        .catch((err) => {
            console.error('Error getting card accumulated time:', err);
            throw err;
        });
}

// Sync time tracking data to MySQL
function syncTimeTrackingToMySQL() {
    console.log('Syncing time tracking data to MySQL...');
    
    // Sync ALL records (including active sessions) that haven't been synced
    return sqlite('zone_time_tracking')
        .where('synced_to_server', 0)
        .select('*')
        .then((records) => {
            if (records.length === 0) {
                console.log('No new time tracking records to sync');
                return;
            }
            
            console.log(`Found ${records.length} records to sync`);
            
            const syncPromises = records.map((record) => {
                const mysqlData = {
                    card_no: record.card_no,
                    zone_id: record.zone_id,
                    zone_name: record.zone_name,
                    session_start: formatDateTimeForMySQL(record.session_start),
                    session_end: record.session_end ? formatDateTimeForMySQL(record.session_end) : null,
                    session_duration: record.session_duration || 0,
                    accumulated_time: record.accumulated_time || 0,
                    device_id: record.device_id,
                    created_at: formatDateTimeForMySQL(record.created_at),
                    synced_to_server: 1
                };
                
                console.log(`Syncing record ${record.id}: card ${record.card_no}, zone ${record.zone_name}, active: ${!record.session_end}`);
                
                // Check if this record already exists in MySQL (by card_no, zone_id, and session_start)
                return knex('zone_time_tracking')
                    .where({
                        card_no: record.card_no,
                        zone_id: record.zone_id,
                        session_start: mysqlData.session_start
                    })
                    .first()
                    .then((existingRecord) => {
                        if (existingRecord) {
                            console.log(`Record already exists in MySQL (ID: ${existingRecord.id}), updating instead of inserting`);
                            // Update existing record
                            return knex('zone_time_tracking')
                                .where('id', existingRecord.id)
                                .update(mysqlData);
                        } else {
                            console.log(`Creating new record in MySQL for card ${record.card_no} in zone ${record.zone_name}`);
                            // Insert new record
                            return knex('zone_time_tracking').insert(mysqlData);
                        }
                    })
                    .then(() => {
                        // Mark as synced in SQLite
                        return sqlite('zone_time_tracking')
                            .where('id', record.id)
                            .update({ synced_to_server: 1 });
                    })
                    .catch((err) => {
                        console.error(`Error syncing time tracking record ${record.id}:`, err);
                        throw err;
                    });
            });
            
            return Promise.all(syncPromises);
        })
        .then(() => {
            console.log('Time tracking sync completed');
        })
        .catch((err) => {
            console.error('Error during time tracking sync:', err);
        });
}

// Format time Duration to HH:MM:SS
function formatTimeDuration(seconds) {
    if (!seconds || seconds === 0) return '0 minutes';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
        return `${hours}h ${minutes}m`;
    } else {
        return `${minutes} minutes`;
    }
}

// API Routes
router.get('/card/:card_no', function (req, res, next) {
    getCardAccumulatedTime(req.params.card_no)
        .then((zoneTimes) => {
            Object.keys(zoneTimes).forEach(zoneId => {
                zoneTimes[zoneId].formatted_time = formatTimeDuration(zoneTimes[zoneId].accumulated_time);
            });
            res.json({ card_no: req.params.card_no, zone_times: zoneTimes });
        })
        .catch((err) => {
            console.error('Error getting card accumulated time:', err);
            res.status(500).json({ error: 'Error getting card accumulated time' });
        });
});

// Cleanup route to fix duplicate sessions
router.post('/cleanup', function(req, res) {
    const { card_no, zone_id } = req.body;
    
    if (!card_no || !zone_id) {
        return res.status(400).json({ 
            error: 'Missing card_no or zone_id' 
        });
    }
    
    console.log('Manual cleanup requested for card:', card_no, 'zone:', zone_id);
    
    cleanupDuplicateSessions(card_no, zone_id)
        .then(() => {
            res.json({ 
                status: 'success', 
                message: 'Cleanup completed for card ' + card_no + ' in zone ' + zone_id
            });
        })
        .catch(err => {
            console.error('Cleanup failed:', err);
            res.status(500).json({ 
                error: 'Cleanup failed', 
                details: err.message 
            });
        });
});

// Get current active sessions for debugging
router.get('/active-sessions', function(req, res) {
    sqlite('zone_time_tracking')
        .select('*')
        .where('session_end', null)
        .orderBy('session_start', 'desc')
        .then((sessions) => {
            // Calculate current session duration for active sessions
            sessions.forEach(session => {
                const sessionStart = new Date(session.session_start);
                const now = new Date();
                session.current_duration = Math.floor((now - sessionStart) / 1000);
                session.formatted_duration = formatTimeDuration(session.current_duration);
            });
            res.json({ active_sessions: sessions });
        })
        .catch((err) => {
            console.error('Error getting active sessions:', err);
            res.status(500).json({ error: 'Error getting active sessions' });
        });
});

// Get accumulated time for a specific zone
router.get('/zone/:zone_id/accumulated-time', function(req, res) {
    const zone_id = req.params.zone_id;
    sqlite('zone_time_tracking')
        .select('card_no', 'zone_name', 'accumulated_time')
        .where('zone_id', zone_id)
        .orderBy('accumulated_time', 'desc')
        .then((results) => {
            const cardTimes = {};
            results.forEach(session => {
                if (!cardTimes[session.card_no] || !cardTimes[session.card_no].accumulated_time) {
                    cardTimes[session.card_no] = {
                        card_no: session.card_no,
                        zone_name: session.zone_name,
                        accumulated_time: session.accumulated_time || 0,
                    };
                }
            });
            res.json({ zone_id: zone_id, card_times: cardTimes });
        })
        .catch((err) => {
            console.error('Error getting accumulated time for zone:', err);
            res.status(500).json({ error: 'Error getting accumulated time for zone' });
        });
});

// Force sync active sessions to Sentinel server
router.post('/force-sync-active', function(req, res) {
    console.log('Force sync active sessions requested');
    
    // Reset synced_to_server flag for active sessions so they get synced
    sqlite('zone_time_tracking')
        .where('session_end', null)
        .update({ synced_to_server: 0 })
        .then((updatedCount) => {
            console.log(`Reset sync flag for ${updatedCount} active sessions`);
            
            // Now trigger the sync
            return syncTimeTrackingToMySQL();
        })
        .then(() => {
            res.json({ 
                status: 'success', 
                message: 'Active sessions synced to Sentinel server'
            });
        })
        .catch(err => {
            console.error('Force sync failed:', err);
            res.status(500).json({ 
                error: 'Force sync failed', 
                details: err.message 
            });
        });
});

// Debug route to show all sessions for a specific card
router.get('/debug/card/:card_no', function(req, res) {
    const card_no = req.params.card_no;
    console.log('Debug: Showing all sessions for card:', card_no);
    
    sqlite('zone_time_tracking')
        .select('*')
        .where('card_no', card_no)
        .orderBy('created_at', 'desc')
        .then((sessions) => {
            console.log('Found', sessions.length, 'sessions for card:', card_no);
            sessions.forEach((session, index) => {
                console.log(`Session ${index + 1}:`, {
                    id: session.id,
                    zone_id: session.zone_id,
                    zone_name: session.zone_name,
                    session_start: session.session_start,
                    session_end: session.session_end,
                    session_duration: session.session_duration,
                    created_at: session.created_at,
                    synced_to_server: session.synced_to_server
                });
            });
            
            res.json({
                card_no: card_no,
                total_sessions: sessions.length,
                sessions: sessions
            });
        })
        .catch((err) => {
            console.error('Error getting debug info for card:', card_no, err);
            res.status(500).json({ error: 'Failed to get debug info' });
        });
});

// Check what's in Sentinel server for a specific card
router.get('/sentinel-debug/card/:card_no', function(req, res) {
    const card_no = req.params.card_no;
    console.log('Sentinel Debug: Showing all sessions for card:', card_no);
    
    knex('zone_time_tracking')
        .select('*')
        .where('card_no', card_no)
        .orderBy('created_at', 'desc')
        .then((sessions) => {
            console.log('Found', sessions.length, 'sessions in Sentinel for card:', card_no);
            sessions.forEach((session, index) => {
                console.log(`Sentinel Session ${index + 1}:`, {
                    id: session.id,
                    zone_id: session.zone_id,
                    zone_name: session.zone_name,
                    session_start: session.session_start,
                    session_end: session.session_end,
                    session_duration: session.session_duration,
                    created_at: session.created_at
                });
            });
            
            res.json({
                card_no: card_no,
                total_sessions: sessions.length,
                sessions: sessions
            });
        })
        .catch((err) => {
            console.error('Error getting Sentinel debug info for card:', card_no, err);
            res.status(500).json({ error: 'Failed to get Sentinel debug info' });
        });
});

// Clean up duplicate records in Sentinel server
router.post('/cleanup-sentinel-duplicates', function(req, res) {
    console.log('Cleanup of Sentinel server duplicates requested');
    
    // This will clean up duplicates in the Sentinel server by finding records with same card_no, zone_id, and session_start
    // and keeping only the most recent one
    const cleanupQuery = `
        DELETE t1 FROM zone_time_tracking t1
        INNER JOIN zone_time_tracking t2 
        WHERE t1.id < t2.id 
        AND t1.card_no = t2.card_no 
        AND t1.zone_id = t2.zone_id 
        AND t1.session_start = t2.session_start
    `;
    
    knex.raw(cleanupQuery)
        .then((result) => {
            console.log('Cleaned up duplicate records in Sentinel server');
            res.json({ 
                status: 'success', 
                message: 'Sentinel server duplicates cleaned up',
                affected_rows: result[0].affectedRows
            });
        })
        .catch(err => {
            console.error('Error cleaning up Sentinel duplicates:', err);
            res.status(500).json({ 
                error: 'Cleanup failed', 
                details: err.message 
            });
        });
});

// Recalculate accumulated time for all existing records
router.post('/recalculate-accumulated-time', function(req, res) {
    console.log('Recalculating accumulated time for all existing records...');
    
    // Get all unique card-zone combinations
    sqlite('zone_time_tracking')
        .select('card_no', 'zone_id', 'zone_name')
        .distinct()
        .then((cardZoneCombinations) => {
            console.log(`Found ${cardZoneCombinations.length} unique card-zone combinations to recalculate`);
            
            const recalcPromises = cardZoneCombinations.map(combo => {
                return sqlite('zone_time_tracking')
                    .where({
                        card_no: combo.card_no,
                        zone_id: combo.zone_id
                    })
                    .select('session_duration')
                    .then((sessions) => {
                        // Calculate total accumulated time for this card-zone combination
                        let totalAccumulatedTime = 0;
                        sessions.forEach(session => {
                            if (session.session_duration && session.session_duration > 0) {
                                totalAccumulatedTime += session.session_duration;
                            }
                        });
                        
                        console.log(`Card ${combo.card_no} in zone ${combo.zone_name}: total accumulated time = ${totalAccumulatedTime} seconds`);
                        
                        // Update all sessions for this card-zone combination
                        return sqlite('zone_time_tracking')
                            .where({
                                card_no: combo.card_no,
                                zone_id: combo.zone_id
                            })
                            .update({
                                accumulated_time: totalAccumulatedTime,
                                synced_to_server: 0  // Mark for re-sync
                            });
                    });
            });
            
            return Promise.all(recalcPromises);
        })
        .then(() => {
            console.log('All accumulated times recalculated successfully');
            res.json({ 
                status: 'success', 
                message: 'Accumulated times recalculated for all records'
            });
        })
        .catch(err => {
            console.error('Error recalculating accumulated times:', err);
            res.status(500).json({ 
                error: 'Recalculation failed', 
                details: err.message 
            });
        });
});


// Start a new session when card is tagged into a zone
function startTimeTrackingSession(card_no, zone_id, zone_name, device_id, sub_project = null, project_type = null) {
    console.log(' Starting time tracking session for card:', card_no, 'in zone:', zone_name, 'zone_id:', zone_id, 'sub_project:', sub_project);
    
    // First check if there's already an active session for this card in this zone
    return sqlite('zone_time_tracking')
        .select('*')
        .where({
            card_no: card_no,
            zone_id: zone_id,
            session_end: null
        })
        .first()
        .then((existingSession) => {
            if (existingSession) {
                console.log('Card', card_no, 'already has an active session in zone', zone_name, '- skipping new session creation');
                return existingSession; // Return existing session instead of creating duplicate
            }
            
            // No active session found, create a new one
            console.log('Creating new time tracking session for card:', card_no, 'in zone:', zone_name, 'sub_project:', sub_project);
            return sqlite('zone_time_tracking')
                .insert({
                    card_no: card_no,
                    zone_id: zone_id,
                    zone_name: zone_name,
                    session_start: new Date().toISOString(),
                    session_end: null,
                    session_duration: null,
                    accumulated_time: 0,
                    device_id: device_id,
                    created_at: new Date().toISOString(),
                    synced_to_server: 0,
                    sub_project: sub_project,
                    project_type: project_type
                })
                .then((insertResult) => {
                    console.log('New time tracking session created for card:', card_no, 'in zone:', zone_name, 'sub_project:', sub_project);
                    // Clean up any potential duplicates
                    cleanupDuplicateSessions(card_no, zone_id);
                    return insertResult;
                });
        })
        .catch((err) => {
            console.error('Error in startTimeTrackingSession:', err);
            throw err;
        });
}


// Export the router and functions
module.exports = router;
module.exports.startTimeTrackingSession = startTimeTrackingSession;
module.exports.endTimeTrackingSession = endTimeTrackingSession;
module.exports.getCardAccumulatedTime = getCardAccumulatedTime;
module.exports.formatTimeDuration = formatTimeDuration;
module.exports.syncTimeTrackingToMySQL = syncTimeTrackingToMySQL;
module.exports.formatDateTimeForMySQL = formatDateTimeForMySQL;
module.exports.cleanupDuplicateSessions = cleanupDuplicateSessions;
