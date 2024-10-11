const knex = 
  require('knex')({
    client: 'sqlite3',
    connection: {
      filename: 'tagboard.db'
    }
});

module.exports = knex;