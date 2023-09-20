const knex = require('knex')({
    client: 'mssql',
    connection: {
        host: '10.40.243.66',
        port: 1433,
        user: 'sa',
        password: 'Guardian1',
        database: 'sentinel',
    }
});

module.exports = knex;