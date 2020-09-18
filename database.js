const mariadb = require('mariadb');
const pool =
    mariadb.createPool({host : '172.20.192.65', user : 'guardian', password : 'Guardian1', database : 'guardian', connectionLimit : 10});

module.exports = pool;