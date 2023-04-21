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

module.exports = knex;