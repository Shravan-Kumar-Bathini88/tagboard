const mariadb = require('mariadb');
const pool =
    mariadb.createPool({host : '192.168.50.84', user : 'guardian', password : 'Guardian1', database : 'guardian', connectionLimit : 10, multipleStatements: false});

module.exports = pool;

