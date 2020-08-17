/*var database = require('./database');

setTimeout(() => {setInterval(update, 5000)}, 10000);

let tag_in_status = null;

function update(){
  database.getConnection()
  .then(conn => {
    conn.query('SELECT tag_in FROM register')
        .then(rows => {rows.forEach(element => {
          tag_in_status.push(element.name);
        });;})
        .catch(console.log)
        .then(conn.end);
  })
  .catch(console.log);
}*/