const mariadb = require('mariadb');
const pool =
    mariadb.createPool({host : 'localhost', user : 'guardian', password : 'Guardian1', database : 'guardian', connectionLimit : 5});

module.exports = pool;