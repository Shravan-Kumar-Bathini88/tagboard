var express = require('express');
var router = express.Router();
var hmi = require('../public/js/global').hmi;
var device = require('../public/js/global').device;

/* GET users listing. */
// router.get('/', function(req, res, next) { res.json({hmi: hmi, device: res.locals.device}); });

// provide register data through websocket
router.ws('/', (ws, req) => {
  ws.on('message', (msg) => {

    if(msg == 'get') {
    ws.send(JSON.stringify({hmi: hmi, device: device}));
    }
      
  });
});
  
module.exports = router;