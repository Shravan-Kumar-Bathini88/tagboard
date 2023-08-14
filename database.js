const knex = require('knex')({
    client: 'mssql',
    connection: {
        host: '192.168.50.158',
        port: 1433,
        user: 'sa',
        password: 'Guardian1',
        database: 'sentinel',
    }
});

module.exports = knex;