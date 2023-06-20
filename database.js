const knex = require('knex')({
    client: 'mysql',
    connection: {
        host: '192.168.50.28',
        port: 3306,
        user: 'guardian',
        password: 'Guardian1',
        database: 'tag_oz_minerals',
        pool: {
            max: 100,
            min: 0,
            idleTimeoutMillis: 150000,
        },
    }
});

module.exports = knex;