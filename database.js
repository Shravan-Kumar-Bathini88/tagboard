const knex = 
  require('knex')({
    client: 'mysql', 
    connection: {
      host: 'localhost',
      port: 3306, 
      user: 'root',
      password: 'root',
      database: 'sentinel'
    }, 
    useNullAsDefault: true
  });

module.exports = knex;