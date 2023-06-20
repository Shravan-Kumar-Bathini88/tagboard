const knex = require('knex')({
    client: 'mssql',
    connection: {
        host: 'localhost',
        port: 1433,
        user: 'tagboard',
        password: 'LongPassword1',
        database: 'tagboard',
        pool: {
            max: 5,
            min: 0,
            idleTimeoutMillis: 150000,
        },
    }
});
const mariadb = require('mariadb');
const pool =
    mariadb.createPool({host : '192.168.50.28', user : 'guardian', password : 'Guardian1', database : 'minearc_sentinel', connectionLimit : 100});

module.exports = knex;