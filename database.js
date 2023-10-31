const knex = 
  require('knex')({
    client: 'mysql', 
    connection: {
      host: 'localhost',
      port: 3306, 
      user: 'guardian',
      password: 'Guardian1',
      database: 'sentinel'
    }, 
    useNullAsDefault: true
  });

module.exports = knex;