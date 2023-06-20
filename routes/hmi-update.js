var express = require('express');
var router = express.Router();

var card_details = require('../public/js/global').card_details;
var knex = require('../database');

const HOME_NODE = 2;

// grab scanned card data
router.get('/', function(req, res, next) { 
    res.json({hmi: hmi});
});

// display hmi screen
router.get('/preview', function(req, res, next) {
    res.render('hmi');
});

// TEST FUNCTION TO UPDATE HMI
router.post('/update', function(req, res){
  hmi.name = 'Brad Thorp';
  hmi.date = '16/03/2023';
  hmi.time = '09:31:52';
  hmi.tag_in = 1;
  hmi.card_no = 9434569;
  hmi.is_update = 1;
  
  res.sendStatus(200);
});

// reset card data to blank
router.post('/clear_update', function(req, res){
  hmi.name = '';
  hmi.date = -1;
  hmi.time = -1;
  hmi.tag_in = -1;
  hmi.card_no = -1;
  hmi.is_update = -1;

  res.sendStatus(200);
});

// tag card on - changing zone instead of tag on/off


function zeroFill( number, width )
  {
    width -= number.toString().length;
    if ( width > 0 )
    {
      return new Array( width + (/\./.test( number ) ? 2 : 1) ).join( '0' ) + number;
    }
    return number + ""; // always return a string
  }

module.exports = router;