const mariadb = require('mariadb');
const pool =
    mariadb.createPool({host : '192.168.50.28', user : 'guardian', password : 'Guardian1', database : 'minearc_sentinel', connectionLimit : 100});

module.exports = pool;