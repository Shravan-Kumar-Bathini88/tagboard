const knex = 
  require('knex')({
    client: 'sqlite3',
    connection: {
      filename: 'tagboard.db'
    },
    useNullAsDefault: true
});

module.exports = knex;