const knex = require('knex')({client: 'sqlite3', connection: {filename: 'sentinel.db'}, useNullAsDefault: true});

module.exports = knex;