var express = require('express');
var router = express.Router();

/* GET users listing. */
// router.get('/', function(req, res, next) { res.json({hmi: hmi, device: res.locals.device}); });

// provide register data through websocket
router.ws('/', (ws, req) => {});
  
module.exports = router;