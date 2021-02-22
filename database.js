const mariadb = require('mariadb');
const pool =
    mariadb.createPool({host : '192.168.50.102', user : 'guardian', password : 'Guardian1', database : 'guardian', connectionLimit : 10});

module.exports = pool;