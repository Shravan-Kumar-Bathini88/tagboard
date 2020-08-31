var details = {
   name:'',
   card_no:-1,
   status: -1,
   date:-1,
   time:-1,
   is_update:false
}

var card_details = {
   is_exist:false,
   card_no:-1
}

var hmi = {
   name:'',
   date:-1,
   time:-1,
   tag_in:-1,
   card_no:-1,
   is_update:-1
}

var server_ip = '192.168.1.1';

module.exports.server_ip = server_ip;
module.exports.hmi = hmi;
module.exports.details = details;
module.exports.card_details = card_details;
